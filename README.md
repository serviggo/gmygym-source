# gmygym source code

The source code of [gmygym](https://gmygym.com), a workout tracker by serviggo Inc., published for its
users under the [GNU AGPL v3.0](LICENSE).

gmygym is a modified version of [openGym](https://github.com/DuarteSantos8/openGym) by Duarte Santos.
It is not made or endorsed by the openGym project. Credits and other licences: [NOTICE.md](NOTICE.md).

- This copy matches gmygym commit `d7d7f4bc8a6ecfd75f50780160900e8340998b04`.
- The Gym visual exercise media of openGym is not included. gmygym does not use it, and nobody may
  reuse it without a licence from gymvisual.com.
- Build the web app: `cd frontend && npm ci && VITE_BRAND=gmygym VITE_OWN_MEDIA=1 npm run build`
- Run the server: `docker-compose.yml` and `docs/SELF_HOSTING.md`
- iPhone app: `frontend/ios` and `docs/MOBILE.md`

Questions: support@serviggo.com
