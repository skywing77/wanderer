defmodule WandererApp.Repo.Migrations.FixMapScopesDefault do
  use Ecto.Migration

  def up do
    alter table(:maps_v1) do
      modify :scopes, {:array, :text}, default: fragment("'{wormholes}'")
    end
  end

  def down do
    # Do not restore the malformed charlist-derived default this migration repairs.
    alter table(:maps_v1) do
      modify :scopes, {:array, :text}, default: nil
    end
  end
end
