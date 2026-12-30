# JOS Production Backup Inventory — 2026-12-30

This folder records a point-in-time inventory for the JOS production Supabase project.

## Protected source repositories
The following repositories have a `backup-2026-12-30` branch created from their `main` branch:
- BOKING
- JOS-MITRA
- -JOS-ADMIN
- RUSH-HOUR
- jos-booking
- Jasa-Suruh
- Sales01

## Supabase production project
- Project: JOS-BOOKING-APP
- Project ref: `aqhfkcdglfijdtsgyzmq`
- Region: ap-southeast-1
- Status at inventory: ACTIVE_HEALTHY
- Public tables inventoried: 52
- Applied migrations listed: 86
- Edge Functions listed: 21

## Files in this inventory
- `public-table-inventory.csv`: public table names, RLS flag, row counts reported by Supabase.
- `edge-function-inventory.csv`: deployed function names, versions, status, JWT setting, and source hashes.
- `migration-inventory.csv`: migration versions and names.

## Important recovery limitation
This is a source-control snapshot plus a database metadata inventory. It is **not** a full database backup: customer accounts, orders, messages, uploaded media/storage objects, Vault secrets, auth data, and other live row contents are not exported here. Edge Function source code is not copied into this public repository. Do not treat this inventory as sufficient for a complete disaster restore.

For a complete backup, export a Supabase database dump (schema + data), Storage objects, Auth configuration/data as supported by Supabase, and secrets through a secure channel. Keep secret material out of Git.
