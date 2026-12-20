export const HELP_TEXT = `Mault: run your own Mault server with Docker.

Usage: npx @maultxyz/mault [command] [options]

Commands:
  setup               Answer a few questions, then start Mault (default)
  catalogs [add]      Pick card games and languages to install
  catalogs update     Download newer versions of the installed card catalogs
  catalogs list       Show the published card catalogs and what is installed
  update              Install the newest Mault images and restart
  status              Show what is running
  logs [service]      Follow the logs (server, web, postgres, jobs, ...)
  start | stop        Start or stop every service
  backup [file]       Save a database backup (built-in Postgres only)
  uninstall           Delete Mault: containers, images, data and its files

Options:
  --dir <folder>      Mault's folder (default: the current folder; setup asks)
  --tag <tag>         Image tag to run, such as v1.2.3 (default: latest)
  --help, --version
`;
