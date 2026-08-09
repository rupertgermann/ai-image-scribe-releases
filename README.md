# AI Image Scribe releases and product site

This public repository is the official release channel and low-maintenance
product/support site for AI Image Scribe.

- Product site: <https://rupertgermann.github.io/ai-image-scribe-releases/>
- English product site: <https://rupertgermann.github.io/ai-image-scribe-releases/en/>
- Customer portal: <https://polar.sh/ai-image-scribe/portal>
- Support: <https://github.com/rupertgermann/ai-image-scribe-releases/issues>

Signed desktop installers, update metadata, release notes, and required notices
will be published under GitHub Releases. The site itself is a dependency-free
static build in `docs/` and is deployed through GitHub Pages.

## Verify the site

```sh
npm run typecheck
npm run lint
npm test
```
