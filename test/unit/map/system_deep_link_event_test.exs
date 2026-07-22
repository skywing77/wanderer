defmodule WandererApp.SystemDeepLinkEventTest do
  use WandererApp.DataCase, async: true

  alias WandererAppWeb.MapCoreEventHandler

  defp socket(map_slug \\ "current-map") do
    %Phoenix.LiveView.Socket{assigns: %{map_slug: map_slug}}
  end

  describe "set_system_deep_link UI event" do
    test "patches the current map with a valid system ID using replace history" do
      assert {:reply, %{success: true}, redirected} =
               MapCoreEventHandler.handle_ui_event(
                 "set_system_deep_link",
                 %{"system_id" => "300"},
                 socket()
               )

      assert redirected.redirected ==
               {:live, :patch, %{to: "/current-map?system=300", kind: :replace}}
    end

    test "removes the system query for a null selection" do
      assert {:reply, %{success: true}, redirected} =
               MapCoreEventHandler.handle_ui_event(
                 "set_system_deep_link",
                 %{"system_id" => nil},
                 socket()
               )

      assert redirected.redirected == {:live, :patch, %{to: "/current-map", kind: :replace}}
    end

    test "does not patch invalid payloads" do
      for payload <- [
            %{"system_id" => "0"},
            %{"system_id" => "03"},
            %{"system_id" => "bad"},
            %{"system_id" => 3},
            %{}
          ] do
        assert {:reply, %{success: false}, unchanged} =
                 MapCoreEventHandler.handle_ui_event("set_system_deep_link", payload, socket())

        assert unchanged.redirected == nil
      end
    end

    test "does not patch without a current map slug" do
      for map_slug <- [nil, ""] do
        assert {:reply, %{success: false}, unchanged} =
                 MapCoreEventHandler.handle_ui_event(
                   "set_system_deep_link",
                   %{"system_id" => "300"},
                   socket(map_slug)
                 )

        assert unchanged.redirected == nil
      end
    end
  end
end
