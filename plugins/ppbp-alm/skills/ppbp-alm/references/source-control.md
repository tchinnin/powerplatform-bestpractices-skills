# Solution source: Git, unpacked, managed and unmanaged

**Recommended:** work in a Git repository, and keep the source of every solution there,
unpacked, with package type **`Both`**. Any folder works, with one folder per solution.

- **Why Git:** each change is visible, reviewed and reversible, which matters even more when
  a coding agent works on the project.
- **Why unpacked:** a `.zip` can't be compared or reviewed; the component files can.
- **Why `Both`:** one folder holds the unmanaged version, to rebuild a dev environment, and
  the managed one, for UAT and prod. The packaging tool can't convert one into the other:
  without `Both`, the managed version has to be exported again from an environment.

This is a choice of this skill. Microsoft's tool supports it, but its default is
`Unmanaged`.

## Export and unpack

1. Set the solution's version ([`solutions.md`](solutions.md)).
2. Export the solution **twice** from dev, as unmanaged and as managed, into the same folder:
   `<Name>.zip` and `<Name>_managed.zip`. The tool finds the second file by its name.
3. Do both exports together, with no change in dev in between. Otherwise the folder mixes two
   states of the solution.
4. Unpack both into one folder:

   ```sh
   pac solution unpack --zipfile <Name>.zip --folder <solution folder> --packagetype Both
   ```

5. Review the differences and commit the folder, not the `.zip` files.

## Pack

Always give the package type. Without it, packing a `Both` folder produces only the
unmanaged `.zip`:

```sh
pac solution pack --zipfile <Name>.zip --folder <solution folder> --packagetype Both
```

Use `Managed` to produce only the package to deploy to UAT and prod
([`deployment.md`](deployment.md)).

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Only the unmanaged source in the repository. | Unpack with `Both`, from two exports. |
| Committing the `.zip` instead of the unpacked files. | Commit the unpacked folder. |
| The two exports taken at different times or versions. | Export both together. |
| Packing without a package type and expecting a managed solution. | `--packagetype Both` or `Managed`. |
