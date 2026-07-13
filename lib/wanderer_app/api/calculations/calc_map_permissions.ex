defmodule WandererApp.Api.Calculations.CalcMapPermissions do
  @moduledoc false

  use Ash.Resource.Calculation
  require Ash.Query

  @impl true
  def load(_query, _opts, _context) do
    [
      acls: [
        :owner_id,
        members: [:role, :eve_character_id, :eve_corporation_id, :eve_alliance_id]
      ]
    ]
  end

  @impl true
  def calculate(records, _opts, %{actor: actor}) when not is_nil(actor) do
    Enum.map(records, fn record ->
      [permissions] =
        WandererApp.Permissions.check_characters_access(actor.characters, record.acls)

      permissions
    end)
  end

  @impl true
  def calculate(records, _opts, _context), do: Enum.map(records, fn _record -> 0 end)
end
