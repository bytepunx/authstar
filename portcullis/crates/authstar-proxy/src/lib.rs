pub mod proxy;

use std::sync::Arc;

use authstar_middleware::router::{
    apply_auth_gate, apply_cors, me_routes, oauth_routes, webhook_routes,
};
use authstar_middleware::state::PortcullisState;
use authstar_middleware::upgrade::upgrade_routes;
use axum::Router;

use proxy::proxy_handler;

/// The whole portcullis app over `state`: the public OAuth and webhook routes, the gated
/// self-service, upgrade-page, and reverse-proxy routes, all inside CORS.
pub fn build_app(state: Arc<PortcullisState>) -> Router {
    let proxy_router: Router<Arc<PortcullisState>> = Router::new().fallback(proxy_handler);
    let proxy_router = apply_auth_gate(proxy_router, state.clone());
    // ADR 0071: the self-service family sits behind the same gate as the proxied fallback,
    // so its handlers receive the gate's ForwardContext (and the internal token in it).
    let me_router = apply_auth_gate(me_routes(), state.clone());
    // ADR 0065/0066: the upgrade page is protected, so it sits inside the gate like the proxy.
    let upgrade_router = apply_auth_gate(upgrade_routes(), state.clone());

    let app: Router<Arc<PortcullisState>> = Router::new()
        .merge(oauth_routes())
        .merge(webhook_routes())
        .merge(me_router)
        .merge(upgrade_router)
        .merge(proxy_router);
    let app = apply_cors(app, state.clone());
    app.with_state(state)
}
