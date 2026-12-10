# Deploy do Mini-Gather (uma VM)

Tudo roda numa única VM Ubuntu 24.04. A porta 443 é compartilhada por SNI pelo Caddy L4:

| Domínio | Destino |
| --- | --- |
| `app.example.com` | App (binário `mini-gather`, systemd, `127.0.0.1:8000`) |
| `ws.example.com` | Reverb (`mini-gather reverb:start`, systemd, `127.0.0.1:8080`) |
| `livekit.example.com` | LiveKit (Docker, rede do host, `7880`) |
| `turn.example.com` | TURN/TLS do LiveKit (`5349`), para redes que só liberam a 443 |

O MySQL fica na própria VM, ouvindo só em `127.0.0.1`.

> O `reverb:start` é, oficialmente, um servidor de desenvolvimento: um processo só, com o estado em memória. Para um servidor e cerca de 30 pessoas por espaço ele dá conta. Se precisar escalar, aponte as variáveis `REVERB_*` para o Reverb gerenciado do Laravel Cloud.

## Requisitos

- VM com pelo menos 2 vCPU e 4 GB de RAM. O build de release em Rust é pesado: leva mais de 10 minutos numa máquina de desenvolvimento.
- IP público fixo e quatro registros DNS `A` (`app`, `ws`, `livekit`, `turn`) apontando para ele.
- Portas abertas no firewall da nuvem **e** no `ufw`:

| Porta | Uso |
| --- | --- |
| 80/tcp, 443/tcp | HTTPS e emissão de certificados |
| 7881/tcp | Mídia via ICE-TCP |
| 3478/udp | TURN/UDP |
| 50000-60000/udp | Mídia WebRTC |
| 30000-40000/udp | Relay do TURN |

## 1. Preparar a VM

```bash
sudo apt update && sudo apt install -y git build-essential pkg-config mysql-server docker.io docker-compose-v2 ufw
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt install -y nodejs

sudo ufw allow OpenSSH
sudo ufw allow 80,443,7881/tcp
sudo ufw allow 3478/udp
sudo ufw allow 50000:60000/udp
sudo ufw allow 30000:40000/udp
sudo ufw enable

sudo useradd --create-home --shell /bin/bash minigather
sudo mkdir -p /srv/mini-gather && sudo chown minigather: /srv/mini-gather
# Deixa o deploy.sh reiniciar os serviços sem pedir senha:
echo 'minigather ALL=(root) NOPASSWD: /usr/bin/systemctl restart mini-gather mini-gather-reverb' | sudo tee /etc/sudoers.d/minigather
```

Instale o Rust para o usuário `minigather` (o projeto exige ≥ 1.99):

```bash
sudo -iu minigather bash -c 'curl --proto =https --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y'
```

## 2. Banco de dados

```bash
sudo mysql -e "CREATE DATABASE mini_gather; CREATE USER 'minigather'@'127.0.0.1' IDENTIFIED BY 'TROQUE-ESTA-SENHA'; GRANT ALL ON mini_gather.* TO 'minigather'@'127.0.0.1';"
```

## 3. Código e configuração

```bash
sudo -iu minigather
git clone <URL-DO-REPOSITORIO> /srv/mini-gather && cd /srv/mini-gather
cp deploy/env.production.example .env
sed -i 's/example\.com/SEU-DOMINIO.com/g' .env deploy/caddy.yaml deploy/livekit.yaml
```

Preencha o `.env`:

- `DATABASE_URL`: a senha do passo 2.
- `REVERB_APP_KEY` e `REVERB_APP_SECRET`: gere com `openssl rand -hex 20`.
- `LIVEKIT_API_KEY` e `LIVEKIT_API_SECRET`: gere com `docker run --rm livekit/livekit-server generate-keys` e coloque **o mesmo par** em `deploy/livekit.yaml`, no lugar de `CHANGE_ME_API_KEY: CHANGE_ME_API_SECRET...`.
- `APP_KEY`: depois do primeiro build, rode `./target/release/mini-gather key:generate --show` e cole o valor.

## 4. Caddy e LiveKit

```bash
cd /srv/mini-gather/deploy && sudo docker compose up -d
sudo docker compose logs -f caddy   # espere os certificados serem emitidos
```

## 5. App e Reverb

```bash
cd /srv/mini-gather && ./deploy/deploy.sh   # o primeiro restart falha: as units ainda não existem
sudo cp deploy/mini-gather.service deploy/mini-gather-reverb.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now mini-gather mini-gather-reverb
curl -s https://app.SEU-DOMINIO.com/up   # deve responder 200
```

## 6. Primeiro espaço

```bash
./target/release/mini-gather space:create escritorio "Escritório" voce@empresa.com --owner-name "Seu Nome"
```

O comando imprime uma senha temporária. Entre com ela e troque-a em **Trocar senha**. Depois, em **Membros** (no cabeçalho do espaço), adicione os colegas: cada conta nova mostra uma senha temporária uma única vez, para você repassar.

## 7. Conferir

- Entre de duas máquinas e aproxime os avatares: o vídeo deve aparecer a 3 tiles e sumir a mais de 4. Teste também o compartilhamento de tela.
- Teste de uma rede corporativa. Se o vídeo não conectar, confira se `turn.SEU-DOMINIO.com` tem certificado válido (`sudo docker compose logs caddy`).
- Teste de carga do Reverb, com o `.env` de produção:
  ```bash
  node scripts/reverb-load.mjs 30 10 20 <id-do-espaço>
  ```

## Deploys seguintes

```bash
sudo -iu minigather /srv/mini-gather/deploy/deploy.sh
```

O script faz `git pull`, o build de release, `npm run build` (que embute as variáveis `VITE_REVERB_*` do `.env`), roda as migrations e reinicia os serviços.

## Backup

Guarde as credenciais em `~/.my.cnf` do `minigather` (com `chmod 600`), para a senha não aparecer no cron:

```
[mysqldump]
host=127.0.0.1
user=minigather
password=SENHA
```

Depois agende um dump diário em `crontab -e`:

```
0 3 * * * mkdir -p ~/backups && mysqldump --single-transaction mini_gather | gzip > ~/backups/mini_gather-$(date +\%F).sql.gz
```

Copie esses arquivos para fora da VM: um backup que fica só na própria máquina não sobrevive à perda dela.
