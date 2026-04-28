# Harness

## Cài Đặt Một Lần

```bash
chmod +x ./skills.sh
./skills.sh
npm install
cp .env.example .dev.vars
```

## Cài Đặt D1

Tạo database remote:

```bash
npm run db:create
```

Copy `database_id` được trả về vào `wrangler.jsonc` tại `d1_databases[0].database_id`.

Apply schema local:

```bash
npm run db:apply:local
```

Apply schema remote:

```bash
npm run db:apply:remote
```

Seed dữ liệu demo local:

```bash
npm run db:seed:local
```

Seed dữ liệu demo remote:

```bash
npm run db:seed:remote
```

## Development

```bash
npm run dev
```

Dùng `/api/health` để kiểm tra app truy cập được D1 binding.

## Worker Preview

```bash
npm run preview
```

Lệnh này build bằng OpenNext và serve qua `wrangler dev`, gần môi trường production hơn `next dev`.

## Kiểm Tra

```bash
npm run check
```

Generate Cloudflare binding types sau khi đổi `wrangler.jsonc`:

```bash
npm run cf-typegen
```
