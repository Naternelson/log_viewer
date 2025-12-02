#!/usr/bin/env node

import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { listCommand } from "./commands";
import { parseCommand } from "./commands/parse.command";

yargs(hideBin(process.argv))
    .scriptName("ion")
    .usage("$0 <command> [options]")
    .command(listCommand)
    .command(parseCommand)
    .demandCommand(1, "You must specify a command")
    .strict()
    .help()
    .parse();
