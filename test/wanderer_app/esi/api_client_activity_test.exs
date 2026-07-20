defmodule WandererApp.Esi.ApiClientActivityTest do
  @moduledoc """
  P6-5: verifies the new `get_universe_system_jumps/1` and
  `get_universe_system_kills/1` ESI calls are cached (`@decorate cacheable`,
  TTL >= 1h) so that repeated calls with the same (no) arguments only ever
  perform one real HTTP request each.

  The ESI HTTP layer is stubbed via `Req.Test` (`plug: {Req.Test, name}`
  passed through the existing `opts` argument that every ApiClient function
  already accepts) - no changes to `req_options_for_pool/1` or any other
  shared code were needed to make this testable.
  """
  use WandererApp.DataCase, async: false

  alias WandererApp.Cache
  alias WandererApp.Esi.ApiClient

  @jumps_key "universe-system-jumps"
  @kills_key "universe-system-kills"

  setup do
    Cache.delete(@jumps_key)
    Cache.delete(@kills_key)

    on_exit(fn ->
      Cache.delete(@jumps_key)
      Cache.delete(@kills_key)
    end)

    :ok
  end

  test "get_universe_system_jumps/1 hits ESI once, then serves the cache" do
    test_pid = self()

    Req.Test.stub(__MODULE__, fn conn ->
      send(test_pid, :esi_jumps_called)
      Req.Test.json(conn, [%{"system_id" => 30_000_142, "ship_jumps" => 42}])
    end)

    opts = [plug: {Req.Test, __MODULE__}]

    assert {:ok, [%{"system_id" => 30_000_142, "ship_jumps" => 42}]} =
             ApiClient.get_universe_system_jumps(opts)

    assert_received :esi_jumps_called

    assert {:ok, [%{"system_id" => 30_000_142, "ship_jumps" => 42}]} =
             ApiClient.get_universe_system_jumps(opts)

    refute_received :esi_jumps_called
  end

  test "get_universe_system_kills/1 hits ESI once, then serves the cache" do
    test_pid = self()

    Req.Test.stub(__MODULE__, fn conn ->
      send(test_pid, :esi_kills_called)

      Req.Test.json(conn, [
        %{"system_id" => 30_000_142, "ship_kills" => 3, "npc_kills" => 1, "pod_kills" => 0}
      ])
    end)

    opts = [plug: {Req.Test, __MODULE__}]

    assert {:ok, [%{"system_id" => 30_000_142, "ship_kills" => 3}]} =
             ApiClient.get_universe_system_kills(opts)

    assert_received :esi_kills_called

    assert {:ok, _} = ApiClient.get_universe_system_kills(opts)

    refute_received :esi_kills_called
  end

  test "a system missing from the ESI response is simply not in the list (no crash)" do
    Req.Test.stub(__MODULE__, fn conn ->
      Req.Test.json(conn, [%{"system_id" => 30_000_142, "ship_jumps" => 42}])
    end)

    opts = [plug: {Req.Test, __MODULE__}]

    assert {:ok, list} = ApiClient.get_universe_system_jumps(opts)
    refute Enum.any?(list, &(&1["system_id"] == 30_000_144))
  end
end
