defmodule WandererApp.ServerStatusEventTest do
  # P6-8: header TQ status. Covers the two sides of the new exposure:
  # ServerStatusTracker writing its polled status into WandererApp.Cache, and
  # the "get_server_status" map UI event reading only that cache (no ESI).
  use ExUnit.Case, async: false

  alias WandererApp.Server.ServerStatusTracker
  alias WandererAppWeb.MapCoreEventHandler

  @cache_key "server_status"

  setup do
    case WandererApp.Cache.start_link() do
      {:ok, _pid} -> :ok
      {:error, {:already_started, _pid}} -> :ok
    end

    WandererApp.Cache.delete(@cache_key)
    on_exit(fn -> WandererApp.Cache.delete(@cache_key) end)

    :ok
  end

  defp tracker_state do
    %{
      players: 0,
      retries: 3,
      server_version: "0",
      start_time: "0",
      vip: true,
      in_forced_downtime: false,
      downtime_notified: false
    }
  end

  defp socket, do: %Phoenix.LiveView.Socket{assigns: %{__changed__: %{}}}

  describe "ServerStatusTracker status handling" do
    test "caches and broadcasts the polled status" do
      Phoenix.PubSub.subscribe(WandererApp.PubSub, "server_status")

      status = %{
        players: 23_456,
        server_version: "2666060",
        start_time: "2026-07-17T11:05:00Z",
        vip: false
      }

      {:ok, task_pid} = Task.start_link(fn -> :ok end)
      ref = Process.monitor(task_pid)

      assert {:noreply, new_state} =
               ServerStatusTracker.handle_info({ref, {:status, status}}, tracker_state())

      assert new_state.players == 23_456
      assert new_state.vip == false

      assert {:ok, ^status} = WandererApp.Cache.lookup(@cache_key)
      assert_receive {:server_status, ^status}
    end

    test "retry results do not touch the cache" do
      {:ok, task_pid} = Task.start_link(fn -> :ok end)
      ref = Process.monitor(task_pid)

      assert {:noreply, %{retries: 2}} =
               ServerStatusTracker.handle_info({ref, :retry}, tracker_state())

      assert {:ok, nil} = WandererApp.Cache.lookup(@cache_key)
    end
  end

  describe "get_server_status UI event" do
    test "replies with online status and player count from the cache" do
      WandererApp.Cache.insert(@cache_key, %{
        players: 18_777,
        server_version: "2666060",
        start_time: "2026-07-17T11:05:00Z",
        vip: false
      })

      socket = socket()

      assert {:reply, %{online: true, players: 18_777}, ^socket} =
               MapCoreEventHandler.handle_ui_event("get_server_status", %{}, socket)
    end

    test "reports offline when the tracker cached a vip/downtime status" do
      WandererApp.Cache.insert(@cache_key, %{
        players: 0,
        server_version: "downtime",
        start_time: "2026-07-17T10:58:00Z",
        vip: true
      })

      socket = socket()

      assert {:reply, %{online: false, players: 0}, ^socket} =
               MapCoreEventHandler.handle_ui_event("get_server_status", %{}, socket)
    end

    test "falls back to an optimistic online default when the cache is cold" do
      socket = socket()

      assert {:reply, %{online: true, players: 0}, ^socket} =
               MapCoreEventHandler.handle_ui_event("get_server_status", %{}, socket)
    end

    test "payload carries only the public online flag and player count" do
      WandererApp.Cache.insert(@cache_key, %{
        players: 5,
        server_version: "2666060",
        start_time: "2026-07-17T11:05:00Z",
        vip: false
      })

      assert {:reply, payload, _socket} =
               MapCoreEventHandler.handle_ui_event("get_server_status", %{}, socket())

      assert Map.keys(payload) |> Enum.sort() == [:online, :players]
    end
  end
end
