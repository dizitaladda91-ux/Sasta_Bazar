# Storefront SEO server-rendering plan

The root Pages Router route currently renders the React storefront with `ssr: false`. Crawlers therefore receive metadata but not the Home, Shop, Collection, or Product content.

1. Move Home and Shop to server components or data-backed Pages Router components, preserving existing links and filtering.
2. Render Collection pages from `storefront_content.collection_pages` and the active product catalog on the server.
3. Render Product pages from PostgreSQL product and variant records, including stock, price, description, and review summaries.
4. Keep interactive controls as small client components and share server-fetched data through props.
5. Compare rendered HTML, canonical URLs, metadata, and 404 behavior before removing the catch-all client shell.

This document is a migration plan only; it does not change the current storefront rendering strategy.
