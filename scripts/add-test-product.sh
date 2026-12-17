#!/usr/bin/env bash
# Adds (or resets) a GH₵ 2.00 "Payment Test" product for checking real payments. Safe to run again.
# Hide it afterwards: Admin → Products → Payment Test → Archive.
# Usage: scripts/add-test-product.sh ["<DATABASE_URL>"]   (default: the local database)
set -euo pipefail
TARGET="${1:-postgres://$(whoami)@localhost:5432/reincarnated}"
psql "$TARGET" -v ON_ERROR_STOP=1 --single-transaction -q <<'SQL'
insert into product (name, slug, description, status, price, published_at)
values ('Payment Test', 'payment-test', 'For testing payments only. Nothing will be delivered.', 'active', 200, now())
on conflict (slug) do update set status = 'active', price = 200, sale_price = null, sold_out = false, updated_at = now();
insert into product_variant (product_id, stock)
select id, 20 from product where slug = 'payment-test'
on conflict (product_id, size, colour) do update set stock = 20, updated_at = now();
SQL
psql "$TARGET" -c "select p.name, p.status, p.price / 100.0 as cedis, v.stock from product p join product_variant v on v.product_id = p.id where p.slug = 'payment-test'"
