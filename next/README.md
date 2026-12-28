# next-template

A Next.js 13 template for building apps with Radix UI and Tailwind CSS.

## Usage

```bash
npx create-next-app -e https://github.com/shadcn/next-template
```

## Features

- Next.js 13 App Directory
- Radix UI Primitives
- Tailwind CSS
- Icons from [Lucide](https://lucide.dev)
- Dark mode with `next-themes`
- Tailwind CSS class sorting, merging and linting.

## Newsletter

The newsletter runs on [Resend](https://resend.com). Settings live in
`app/src/config/newsletter.json`.

- **Signing up:** the form at the bottom of each post emails a confirmation
  link. Confirming adds the person to the newsletter's segment and topic in
  Resend. Resend handles unsubscribes.
- **Sending:** `yarn newsletter <slug>` turns a post or bit into a draft in
  Resend. Deploy the post first so its images load, then review, test and send
  the draft from [resend.com/broadcasts](https://resend.com/broadcasts). Add
  `--html` to print the email instead.

Both need `RESEND_API_KEY` (full access, since it manages contacts): in the
Vercel project for the site, and in `.env.local` for the command.

## License

Licensed under the [MIT license](https://github.com/shadcn/ui/blob/main/LICENSE.md).
