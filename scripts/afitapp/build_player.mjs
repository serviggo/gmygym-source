#!/usr/bin/env node
// The 3D movement player and the exercises it plays now come from the exercise library
// (~/projects/exercise-library, the Z-Anatomy figure and its own engine), not from 3dAnimationGenerator. Its
// tools/merge_to_app.mjs writes the player, the movements, frontend/src/lib/anim3d-data.js and the exercise details
// (catalogue/details/). This runs it, with any arguments passed on (--dry, --no-build):
//
//   node scripts/afitapp/build_player.mjs [--dry] [--no-build]
//
// EXERCISE_LIBRARY names another checkout of the library.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const LIB = path.resolve(process.env.EXERCISE_LIBRARY || path.join(os.homedir(), 'projects', 'exercise-library'))
const script = path.join(LIB, 'tools', 'merge_to_app.mjs')
if (!fs.existsSync(script)) { console.error(`no exercise library at ${LIB} (set EXERCISE_LIBRARY)`); process.exit(2) }
execFileSync(process.execPath, [script, '--app', APP, ...process.argv.slice(2)], { cwd: LIB, stdio: 'inherit' })
