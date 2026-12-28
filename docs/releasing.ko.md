# 릴리스 가이드

[English](./releasing.md)

5개 패키지는 항상 동일한 버전을 공유하며 함께 배포됩니다.

1. `packages/*/package.json` 5곳의 `version`을 동일하게 올립니다.
2. `CHANGELOG.md`와 `CHANGELOG.ko.md`에 `## [x.y.z] - YYYY-MM-DD` 섹션을 작성합니다.
3. 외부에 노출되는 모든 표면을 점검·갱신합니다: `README.md`/`README.ko.md`, `packages/*/README.md`, `docs/*.md`/`docs/*.ko.md`, Storybook 3종(`apps/storybook-{react,vue,svelte}`), GitHub Pages 사이트(`apps/site`, 버전 배지와 예제 포함), shadcn 레지스트리(`pnpm build:registry`).
4. 로컬 검증: `pnpm lint && pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:packages && pnpm check:release`.
5. `main`에 반영 후 **Actions → Release → Run workflow**를 실행합니다. (`publish=false`: dry run, `publish=true`: npm 배포 + 태그·GitHub 릴리스 생성)

최초 1회 설정:

- npm: 각 패키지에서 `BlueHeartsWorkShop/color-picker` 및 `release.yml`(`npm` environment)을 [trusted publisher](https://docs.npmjs.com/trusted-publishers)로 등록해 `NPM_TOKEN` 없이 OIDC로 배포합니다. 필요 시 `npm` environment에 필수 리뷰어를 추가할 수 있습니다.
- GitHub Pages: Settings → Pages → Source: **GitHub Actions**.
