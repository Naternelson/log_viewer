#!/usr/bin/env node

import yargs from "yargs";
import {hideBin} from "yargs/helpers"
import { listCommand } from "./list.command";

yargs(hideBin(process.argv))
    .scriptName("ion")
    .usage("$0 <command> [options]")
    .command(listCommand)
    .demandCommand(1, "You must specify a command")
    .strict()
    .help()
    .parse(); 
// collect bot, collect date return the filenames for that
