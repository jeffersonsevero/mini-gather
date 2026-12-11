# Development image: the same toolchain as the production VM (Rust stable + Node 24 from NodeSource).
FROM rust:1.100-bookworm

RUN curl -fsSL https://deb.nodesource.com/setup_24.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/* \
    && rustup component add rustfmt clippy

WORKDIR /app
