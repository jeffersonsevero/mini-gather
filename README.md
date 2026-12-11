# Mini-Gather

Escritório virtual 2D para uso interno: cada pessoa anda com um avatar pelo mapa e, ao se aproximar de alguém, áudio, vídeo e compartilhamento de tela se conectam automaticamente.

- **Backend:** [Laravel for Rust](https://laravel.com/rust/docs) + MySQL
- **Frontend:** Inertia + React + TypeScript + Tailwind, com o mapa em [Phaser](https://phaser.io)
- **Tempo real:** Reverb (posição dos avatares) e [LiveKit](https://livekit.io) (áudio, vídeo e tela)

## Desenvolvimento

O único requisito é o [Docker](https://docs.docker.com/get-docker/) (no Windows e no macOS, o Docker Desktop).

```shell
docker compose up --build
```

A primeira subida compila o backend em Rust e leva cerca de 10 minutos. As seguintes reaproveitam o cache. Quando o log do `app` mostrar o servidor no ar, abra <http://localhost:8000> e entre com uma das contas de exemplo (senha `password`):

| E-mail | Papel no espaço "Escritório" |
| --- | --- |
| `ana@example.com` | Dona (gerencia membros) |
| `bruno@example.com` | Membro |

Para testar a proximidade, entre com cada conta num navegador (ou numa janela anônima) e aproxime os avatares.

Na primeira subida, o container cria o `.env` a partir do `.env.example`, gera a `APP_KEY`, roda as migrations e popula o banco. Salvar um arquivo em `src/` recompila e reinicia o servidor. Mudanças em `resources/` são recarregadas pelo Vite.

### Serviços

| Serviço | Porta | Papel |
| --- | --- | --- |
| `app` | 8000, 5173 | Servidor, fila e Vite (`npm run dev`) |
| `reverb` | 8080 | WebSocket (`reverb:start`) |
| `mysql` | 3306 | Banco (`root` / `password`) |
| `livekit` | 7880, 7881, 7882/udp | Servidor de mídia em modo dev |

### Comandos úteis

Rode os comandos do projeto dentro do container `app`:

```shell
docker compose exec app cargo test
docker compose exec app cargo clippy --all-targets
docker compose exec app cargo fmt
docker compose exec app npm run types:check
docker compose exec app npm run check
docker compose exec app cargo run -- route:list
docker compose exec app cargo run -- migrate:fresh --seed
```

Para parar, use `docker compose down`. Para começar do zero (banco, caches e dependências), use `docker compose down -v` e apague o `.env`.

## Arquitetura

- **Espaços e membros:** cada espaço tem um mapa e membros com papel `owner` ou `member`. Só o dono gerencia membros (`SpacePolicy`).
- **Movimento:** os navegadores trocam a posição entre si por *whispers* no canal de presença `space.{id}` do Reverb. O servidor só autoriza a entrada no canal e salva a última posição a cada 10 segundos.
- **Mídia:** há uma sala LiveKit por espaço. O servidor emite o token (`POST /spaces/{id}/media-token`) e cada navegador assina o áudio e o vídeo de quem está a até 3 tiles de distância.
- **Mapa:** arquivo do [Tiled](https://www.mapeditor.org) em `public/maps/`, com as camadas `ground` e `walls` (colisão).

A organização das pastas e as convenções de código estão no [AGENTS.md](AGENTS.md).

## Contribuindo

- Antes de abrir o PR, rode os testes, o clippy, o fmt e os checks do frontend (os mesmos do CI, em `.github/workflows/ci.yml`).

## Deploy

Produção roda numa VM única com systemd, Caddy e LiveKit. O passo a passo está em [deploy/README.md](deploy/README.md).
