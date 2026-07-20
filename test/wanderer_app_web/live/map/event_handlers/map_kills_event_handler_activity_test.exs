defmodule WandererAppWeb.MapKillsEventHandlerActivityTest do
  @moduledoc """
  P6-5: unit tests for the `get_system_activity` UI event
  (`MapKillsEventHandler.handle_ui_event/3`), mirroring the direct
  bare-socket style used in `test/unit/map/map_tabs_server_contract_test.exs`
  (no LiveView test harness needed to exercise a handler function directly).

  The two ESI-backed `WandererApp.Esi.ApiClient` calls underneath are
  `@decorate cacheable`, so seeding `WandererApp.Cache` directly with the
  exact keys they use exercises the full lookup/aggregation logic without
  touching the network.
  """
  use WandererApp.DataCase, async: false

  alias WandererApp.Cache
  alias WandererAppWeb.MapKillsEventHandler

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

  defp socket, do: %Phoenix.LiveView.Socket{assigns: %{map_id: "map-1"}}

  test "returns aggregated jumps/kills for the requested system" do
    Cache.put(@jumps_key, {:ok, [%{"system_id" => 30_000_142, "ship_jumps" => 42}]})

    Cache.put(
      @kills_key,
      {:ok, [%{"system_id" => 30_000_142, "ship_kills" => 3, "npc_kills" => 1, "pod_kills" => 0}]}
    )

    current_socket = socket()

    assert {:reply, reply, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => "30000142"},
               current_socket
             )

    assert reply == %{
             "system_id" => 30_000_142,
             "activity" => %{
               "ship_jumps" => 42,
               "ship_kills" => 3,
               "npc_kills" => 1,
               "pod_kills" => 0
             }
           }
  end

  test "defaults to zero for a system absent from both ESI lists" do
    Cache.put(@jumps_key, {:ok, []})
    Cache.put(@kills_key, {:ok, []})

    current_socket = socket()

    assert {:reply, reply, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => "30000144"},
               current_socket
             )

    assert reply == %{
             "system_id" => 30_000_144,
             "activity" => %{
               "ship_jumps" => 0,
               "ship_kills" => 0,
               "npc_kills" => 0,
               "pod_kills" => 0
             }
           }
  end

  test "returns a public unavailable error when either ESI call errors" do
    Cache.put(@jumps_key, {:error, "Request failed"})
    Cache.put(@kills_key, {:ok, []})

    current_socket = socket()

    assert {:reply, %{"error" => "unavailable"}, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => "30000142"},
               current_socket
             )
  end

  test "returns unavailable instead of fabricating zeroes for an unexpected ESI response" do
    Cache.put(@jumps_key, {:ok, []})
    Cache.put(@kills_key, {:ok, %{}})

    current_socket = socket()

    assert {:reply, %{"error" => "unavailable"}, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => "30000142"},
               current_socket
             )
  end

  test "returns unavailable when any jumps-list record has a malformed schema" do
    Cache.put(@kills_key, {:ok, []})
    current_socket = socket()

    malformed_lists = [
      [%{}],
      [%{"system_id" => "30000142", "ship_jumps" => 7}],
      [%{"system_id" => 30_000_142, "ship_jumps" => -1}],
      [%{"system_id" => 30_000_142, "ship_jumps" => 1.5}]
    ]

    for malformed_list <- malformed_lists do
      Cache.put(@jumps_key, {:ok, malformed_list})

      assert {:reply, %{"error" => "unavailable"}, ^current_socket} =
               MapKillsEventHandler.handle_ui_event(
                 "get_system_activity",
                 %{"system_id" => "30000144"},
                 current_socket
               )
    end
  end

  test "returns unavailable when any kills-list record has a malformed schema" do
    Cache.put(@jumps_key, {:ok, []})
    current_socket = socket()

    malformed_lists = [
      [%{}],
      [%{"system_id" => "30000142", "ship_kills" => 1, "npc_kills" => 2, "pod_kills" => 0}],
      [%{"system_id" => 30_000_142, "ship_kills" => 1, "npc_kills" => 2}],
      [%{"system_id" => 30_000_142, "ship_kills" => -1, "npc_kills" => 2, "pod_kills" => 0}],
      [%{"system_id" => 30_000_142, "ship_kills" => 1, "npc_kills" => 2.5, "pod_kills" => 0}]
    ]

    for malformed_list <- malformed_lists do
      Cache.put(@kills_key, {:ok, malformed_list})

      assert {:reply, %{"error" => "unavailable"}, ^current_socket} =
               MapKillsEventHandler.handle_ui_event(
                 "get_system_activity",
                 %{"system_id" => "30000144"},
                 current_socket
               )
    end
  end

  test "invalid system_id returns an error reply instead of crashing" do
    current_socket = socket()

    assert {:reply, %{"error" => "invalid_input"}, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => "not-a-number"},
               current_socket
             )
  end

  test "accepts an integer system_id" do
    Cache.put(@jumps_key, {:ok, [%{"system_id" => 30_000_142, "ship_jumps" => 7}]})
    Cache.put(@kills_key, {:ok, []})

    current_socket = socket()

    assert {:reply, reply, ^current_socket} =
             MapKillsEventHandler.handle_ui_event(
               "get_system_activity",
               %{"system_id" => 30_000_142},
               current_socket
             )

    assert reply["activity"]["ship_jumps"] == 7
    assert reply["system_id"] == 30_000_142
  end
end
