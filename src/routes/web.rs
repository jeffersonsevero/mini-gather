use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    media_tokens, passwords, sessions, space_members, space_positions, spaces, welcome,
};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", sessions::destroy);
        route.get("/settings/password", passwords::edit);
        route.put("/settings/password", passwords::update);

        route.get("/spaces", spaces::index);
        route.get("/spaces/{space:slug}", spaces::show);
        route.put("/spaces/{space}/position", space_positions::update);
        route.post("/spaces/{space}/media-token", media_tokens::store);
        route.get("/spaces/{space}/members", space_members::index);
        route.post("/spaces/{space}/members", space_members::store);
        route.delete("/spaces/{space}/members/{user}", space_members::destroy);
    });

    route.fallback(async || laravel::abort(404));
}
