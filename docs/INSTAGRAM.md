# Instagram → I’m a Runner (automatic)

Post on Instagram as you normally do. I’m a Runner picks the post up automatically and shows it on:

- the **homepage** ("Fresh from the feed" section, latest 8 posts)
- the **/instagram** page (latest 48)
- the **shoe page** of every shoe you name in the caption ("Seen on our Instagram")

Your **Facebook Page** can get the same post with no code: in Instagram go to
**Settings → Accounts Center → Sharing across profiles → turn on "Share to Facebook"** for posts and reels.

## How it works

- Every 30 minutes (once a day on Vercel Hobby), the `INSTAGRAM_SYNC` job reads your latest 50 posts
  through the official Instagram API. Admins can also press **Sync now** in **Admin → Instagram**.
- The post image (or video cover / first carousel image) is copied to I’m a Runner’s own storage, because
  Instagram's image links expire.
- **Edit a caption** on Instagram → the site updates. **Delete a post** → it disappears from the site.
- **Hide a post** from the website only: Admin → Instagram → *Hide from site*.
- I’m a Runner only *reads* your account. It never posts, likes or comments, and never scrapes Instagram.

### Linking posts to shoes

Write the shoe's name in the caption and the post shows up on that shoe's page:

| In your caption | Links to |
|---|---|
| `Nike Pegasus 41` or `Pegasus 41` | Pegasus 41 page |
| `#pegasus41` or `#novablast5` | that shoe |

Matching is whole-word ("Pegasus 4" never matches "Pegasus 41") and ignores everyday words.

## One-time setup (about 20 minutes)

1. **Professional account** – Instagram app → Settings → *Account type and tools* →
   *Switch to professional account* (Business or Creator). No Facebook Page is needed for this method.
2. **Meta app** – at <https://developers.facebook.com> → *My Apps* → *Create app* → type **Business**.
3. Add the **Instagram** product → **API setup with Instagram login**.
4. Under *Generate access tokens*, add your Instagram account (accept the tester invite in the Instagram
   app: Settings → Website permissions → Tester invites), then click **Generate token**.
   The permission needed is `instagram_business_basic` (read your own profile and media).
5. Put the token in your server environment — **never** in code or in the admin UI:
   ```
   INSTAGRAM_ACCESS_TOKEN=IGAA...
   INSTAGRAM_HANDLE=imarunner.in        # optional, for "Follow" buttons
   ```
   Locally: `.env`. On Vercel: Project → Settings → Environment Variables, then redeploy.
6. Admin → **Instagram** → **Sync now**. Your posts appear on the site.

While the Meta app is in *development* mode it works for accounts added as testers — that's enough for
your own account. App Review is only needed if other people's accounts will connect.

## Keeping the token alive

Long-lived tokens last about **60 days**. Refresh before then (any time after the first 24 hours):

```
npm run instagram:refresh-token
```

It prints a new token — paste it into `INSTAGRAM_ACCESS_TOKEN` (and redeploy on Vercel).
If the token expires, Admin → Instagram shows **Error: token expired**, admins get the usual job-failure
alert, and the posts already on the site stay visible.
