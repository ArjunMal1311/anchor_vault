// Migrations are an early feature. Currently, they're nothing more than this
// single deploy script that's invoked from the CLI, injecting a provider
// configured from the workspace's Anchor.toml.

import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";

module.exports = async function (_provider: anchor.Provider) {
  // Configure client to use the provider.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AnchorVault as Program<anchor.Idl>;
  // Add your deploy script here.
  const payer = (program.provider as anchor.AnchorProvider).wallet;
  const programId = program.programId;
};
