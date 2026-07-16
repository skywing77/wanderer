defmodule WandererApp.MapRoutesTheraConnectionsTest do
  @moduledoc """
  Tests for the P6-3 `get_thera_connections` UI event on
  `WandererAppWeb.MapRoutesEventHandler`.

  Exercises the handler directly against a bare `Phoenix.LiveView.Socket`,
  mirroring the pattern in `test/unit/map/map_tabs_server_contract_test.exs`.
  The Thera/Turnur EVE-Scout cache (`WandererApp.Cache` keys
  `:thera_data_fetcher` / `:turnur_data_fetcher`) and the system static info
  cache (`Cachex` `:system_static_info_cache`) are seeded directly so no
  network/ESI call is ever made.
  """

  use WandererApp.DataCase, async: false

  import WandererApp.MapTestHelpers

  alias WandererAppWeb.MapRoutesEventHandler

  @thera_id 31_000_005
  @turnur_id 31_001_210
  # Jita/Amarr are already provided by setup_system_static_info_cache/0.
  @jita_id 30_000_142
  @amarr_id 30_002_187

  setup do
    setup_system_static_info_cache()

    Cachex.put(:system_static_info_cache, @thera_id, %{
      solar_system_id: @thera_id,
      solar_system_name: "Thera",
      solar_system_name_lc: "thera",
      region_name: "Thera",
      system_class: 12,
      security: "0.0",
      class_title: "Thera",
      is_shattered: true
    })

    Cachex.put(:system_static_info_cache, @turnur_id, %{
      solar_system_id: @turnur_id,
      solar_system_name: "Turnur",
      solar_system_name_lc: "turnur",
      region_name: "Metropolis",
      system_class: 7,
      security: "0.4",
      class_title: "0.4",
      is_shattered: false
    })

    on_exit(fn ->
      WandererApp.Cache.delete(:thera_data_fetcher)
      WandererApp.Cache.delete(:turnur_data_fetcher)
    end)

    :ok
  end

  defp socket(assigns), do: %Phoenix.LiveView.Socket{assigns: assigns}

  describe "get_thera_connections UI event" do
    test "maps cached Thera/Turnur pairs to the away system, dropping the scout side" do
      WandererApp.Cache.put(:thera_data_fetcher, [
        %{
          source_solar_system_id: @thera_id,
          destination_solar_system_id: @jita_id,
          mass_status: 0,
          time_status: 0,
          ship_size_type: 2
        }
      ])

      WandererApp.Cache.put(:turnur_data_fetcher, [
        %{
          source_solar_system_id: @amarr_id,
          destination_solar_system_id: @turnur_id,
          mass_status: 0,
          time_status: 1,
          ship_size_type: 1
        }
      ])

      test_socket = socket(%{map_loaded?: true})

      assert {:reply, reply, ^test_socket} =
               MapRoutesEventHandler.handle_ui_event("get_thera_connections", %{}, test_socket)

      assert Map.keys(reply) |> Enum.sort() == [
               :connections,
               :thera_solar_system_id,
               :turnur_solar_system_id
             ]

      assert reply.thera_solar_system_id == "#{@thera_id}"
      assert reply.turnur_solar_system_id == "#{@turnur_id}"

      connections_by_system = Map.new(reply.connections, &{&1.solar_system_id, &1})

      assert map_size(connections_by_system) == 2

      jita_connection = connections_by_system["#{@jita_id}"]
      assert jita_connection.time_status == 0
      assert jita_connection.ship_size_type == 2
      assert jita_connection.mass_status == 0
      assert jita_connection.system_static_info.solar_system_name == "Jita"
      assert jita_connection.system_static_info.region_name == "The Forge"
      assert jita_connection.system_static_info.security == "0.9"

      amarr_connection = connections_by_system["#{@amarr_id}"]
      assert amarr_connection.time_status == 1
      assert amarr_connection.ship_size_type == 1
      assert amarr_connection.system_static_info.solar_system_name == "Amarr"

      # No token/personal data of any kind on the wire.
      refute Map.has_key?(reply, :token)
      refute Map.has_key?(reply, :character)
      refute Map.has_key?(reply, :user)
    end

    test "returns an empty connections list when neither cache has been populated yet" do
      test_socket = socket(%{map_loaded?: true})

      assert {:reply, reply, ^test_socket} =
               MapRoutesEventHandler.handle_ui_event("get_thera_connections", %{}, test_socket)

      assert reply.connections == []
      assert reply.thera_solar_system_id == nil
      assert reply.turnur_solar_system_id == nil
    end

    test "drops entries where neither or both sides look like the scout system" do
      WandererApp.Cache.put(:thera_data_fetcher, [
        # Neither side is Thera (system_class 12) or named "turnur" - can't
        # tell which end is the wandering destination, so it's dropped
        # rather than guessed.
        %{
          source_solar_system_id: @jita_id,
          destination_solar_system_id: @amarr_id,
          mass_status: 0,
          time_status: 1,
          ship_size_type: 1
        }
      ])

      test_socket = socket(%{map_loaded?: true})

      assert {:reply, reply, ^test_socket} =
               MapRoutesEventHandler.handle_ui_event("get_thera_connections", %{}, test_socket)

      assert reply.connections == []
      assert reply.thera_solar_system_id == nil
    end

    test "falls through to the core handler (no-op) when the map isn't loaded" do
      test_socket = socket(%{map_loaded?: false})

      assert {:noreply, ^test_socket} =
               MapRoutesEventHandler.handle_ui_event("get_thera_connections", %{}, test_socket)
    end
  end
end
