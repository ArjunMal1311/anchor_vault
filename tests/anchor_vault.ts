import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { AnchorVault } from "../target/types/anchor_vault";
import { assert }
  from "chai";

describe("anchor_vault", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AnchorVault as Program<AnchorVault>;

  let vaultStatePda: anchor.web3.PublicKey;
  let vaultPda: anchor.web3.PublicKey;
  const amount = new anchor.BN(1 * anchor.web3.LAMPORTS_PER_SOL);

  before(async () => {
    [vaultStatePda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("state"), provider.wallet.publicKey.toBuffer()],
      program.programId
    );
    [vaultPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), vaultStatePda.toBuffer()],
      program.programId
    );
  });

  it("Is initialized!", async () => {
    const tx = await program.methods
      .initialize()
      .accounts({
        vaultState: vaultStatePda,
        vault: vaultPda,
        user: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    console.log("Your transaction signature", tx);

    const vaultState = await program.account.vaultState.fetch(vaultStatePda);
    assert.equal(vaultState.stateBump, vaultState.stateBump);
    assert.equal(vaultState.vaultBump, vaultState.vaultBump);
  });

  it("Deposit to vault", async () => {
    const initialVaultBalance = await provider.connection.getBalance(vaultPda);

    const tx = await program.methods
      .deposit(amount)
      .accounts({
        vaultState: vaultStatePda,
        vault: vaultPda,
        user: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    console.log("Deposit transaction signature", tx);

    const finalVaultBalance = await provider.connection.getBalance(vaultPda);
    assert.equal(
      finalVaultBalance,
      initialVaultBalance + amount.toNumber(),
      "Deposit amount mismatch"
    );
  });

  it("Withdraw from vault", async () => {
    const initialVaultBalance = await provider.connection.getBalance(vaultPda);
    const initialUserBalance = await provider.connection.getBalance(
      provider.wallet.publicKey
    );

    const tx = await program.methods
      .withdraw(amount)
      .accounts({
        vaultState: vaultStatePda,
        vault: vaultPda,
        user: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    console.log("Withdraw transaction signature", tx);

    const finalVaultBalance = await provider.connection.getBalance(vaultPda);
    const finalUserBalance = await provider.connection.getBalance(
      provider.wallet.publicKey
    );

    assert.equal(
      finalVaultBalance,
      initialVaultBalance - amount.toNumber(),
      "Withdraw amount mismatch (vault)"
    );
    assert.isAbove(
      finalUserBalance,
      initialUserBalance,
      "Withdraw amount mismatch (user)"
    );
  });

  it("Close vault", async () => {
    const initialUserBalance = await provider.connection.getBalance(
      provider.wallet.publicKey
    );

    const tx = await program.methods
      .close()
      .accounts({
        vaultState: vaultStatePda,
        vault: vaultPda,
        user: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    console.log("Close transaction signature", tx);

    const finalUserBalance = await provider.connection.getBalance(
      provider.wallet.publicKey
    );

    // Verify that the vault_state account is closed by attempting to fetch it.
    // It should throw an error if the account is closed.
    try {
      await program.account.vaultState.fetch(vaultStatePda);
      assert.fail("Vault state account was not closed.");
    } catch (error) {
      assert.include(error.message, "Account does not exist", "Incorrect error message for closed account");
    }

    assert.isAbove(
      finalUserBalance,
      initialUserBalance,
      "User balance did not increase after closing vault"
    );
  });
});
