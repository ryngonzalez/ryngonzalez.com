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
- **Sending:** when a production deploy includes a new post or bit, its email
  version is created as a draft in Resend and Kathryn gets an email with a link
  to review and send it. Readers get nothing until then. "New" means the
  `publishedDate` is on or after `draftPostsSince` and there's no draft for it
  yet. To skip one, add `newsletter: false` to its frontmatter.
- **By hand:** `yarn newsletter <slug>` creates a draft for any post, or a fresh
  one after an edit. Add `--html` to print the email instead.

Both need `RESEND_API_KEY` (full access, since it manages contacts): in the
Vercel project for the site, and in `.env.local` for the command.

## License

Licensed under the [MIT license](https://github.com/shadcn/ui/blob/main/LICENSE.md).
