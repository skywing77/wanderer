defmodule WandererApp.MapTabsServerContractTest do
  use WandererApp.DataCase, async: false

  alias WandererApp.{MapRepo, Maps}
  alias WandererAppWeb.MapCoreEventHandler

  describe "get_available_maps_for_ui/1" do
    test "projects, sorts, and normalizes modern and legacy scopes" do
      {user, character} = user_with_character()
      suffix = System.unique_integer([:positive])

      maps = [
        insert(:map, %{
          owner_id: character.id,
          name: "beta map",
          slug: "beta-map-#{suffix}",
          scopes: [:pochven]
        }),
        insert(:map, %{
          owner_id: character.id,
          name: "Alpha map",
          slug: "alpha-map-a-#{suffix}",
          scope: :stargates,
          scopes: nil
        }),
        insert(:map, %{
          owner_id: character.id,
          name: "alpha map",
          slug: "alpha-map-b-#{suffix}",
          scope: :none,
          scopes: []
        }),
        insert(:map, %{
          owner_id: character.id,
          name: "all space",
          slug: "all-space-#{suffix}",
          scope: :all,
          scopes: nil
        }),
        insert(:map, %{
          owner_id: character.id,
          name: "wormhole space",
          slug: "wormhole-space-#{suffix}",
          scope: :wormholes,
          scopes: nil
        })
      ]

      assert {:ok, tabs} = Maps.get_available_maps_for_ui(user)

      projected_order =
        Enum.map(tabs, &{String.downcase(&1.name), String.downcase(&1.slug)})

      assert projected_order == Enum.sort(projected_order)

      assert Enum.all?(tabs, &(Map.keys(&1) |> Enum.sort() == [:name, :scopes, :slug]))

      tabs_by_slug = Map.new(tabs, &{&1.slug, &1})
      [modern, stargates, none, all, wormholes] = maps

      assert tabs_by_slug[modern.slug].scopes == [:pochven]
      assert tabs_by_slug[stargates.slug].scopes == [:hi, :low, :null]
      assert tabs_by_slug[none.slug].scopes == []
      assert tabs_by_slug[all.slug].scopes == [:wormholes, :hi, :low, :null, :pochven]
      assert tabs_by_slug[wormholes.slug].scopes == [:wormholes]
    end

    test "filters zero permissions while direct character access overrides a corporation block" do
      corporation_id = System.unique_integer([:positive])
      {user, character} = user_with_character(%{corporation_id: corporation_id})
      {_owner_user, owner} = user_with_character()

      denied_map = insert(:map, %{owner_id: owner.id, name: "denied map"})
      denied_acl = insert(:access_list, %{owner_id: character.id})
      associate_map_and_acl(denied_map, denied_acl)

      allowed_map = insert(:map, %{owner_id: owner.id, name: "allowed map"})
      allowed_acl = insert(:access_list, %{owner_id: owner.id})
      associate_map_and_acl(allowed_map, allowed_acl)

      insert(:access_list_member, %{
        access_list_id: allowed_acl.id,
        eve_character_id: character.eve_id,
        role: :viewer
      })

      insert(:access_list_member, %{
        access_list_id: allowed_acl.id,
        eve_corporation_id: to_string(corporation_id),
        role: :blocked
      })

      assert {:ok, tabs} = Maps.get_available_maps_for_ui(user)
      slugs = Enum.map(tabs, & &1.slug)

      assert allowed_map.slug in slugs
      refute denied_map.slug in slugs
      assert {:ok, %{id: allowed_id}} = Maps.get_available_map_for_user(allowed_map.slug, user)
      assert allowed_id == allowed_map.id
      assert {:error, :unavailable} = Maps.get_available_map_for_user(denied_map.slug, user)

      socket = %Phoenix.LiveView.Socket{
        assigns: %{current_user: user, map_slug: "source-map"}
      }

      assert {:reply, %{success: false, error: "unavailable"}, ^socket} =
               MapCoreEventHandler.handle_ui_event(
                 "change_map",
                 %{"map_slug" => denied_map.slug},
                 socket
               )

      refute_receive {"change_map", _slug}
    end
  end

  describe "change_map UI event" do
    test "navigates only to a permitted, non-deleted destination" do
      {user, character} = user_with_character()
      target = insert(:map, %{owner_id: character.id, name: "target map"})
      deleted = insert(:map, %{owner_id: character.id, name: "deleted map"})
      deleted = WandererApp.Api.Map.mark_as_deleted!(deleted)

      socket = %Phoenix.LiveView.Socket{
        assigns: %{current_user: user, map_slug: "source-map"}
      }

      assert {:reply, %{success: true}, ^socket} =
               MapCoreEventHandler.handle_ui_event(
                 "change_map",
                 %{"map_slug" => target.slug},
                 socket
               )

      assert_receive {"change_map", target_slug}
      assert target_slug == target.slug

      same_map_socket = %Phoenix.LiveView.Socket{
        assigns: %{current_user: user, map_slug: target.slug}
      }

      assert {:reply, %{success: true}, ^same_map_socket} =
               MapCoreEventHandler.handle_ui_event(
                 "change_map",
                 %{"map_slug" => target.slug},
                 same_map_socket
               )

      refute_receive {"change_map", _slug}

      for body <- [
            %{"map_slug" => "missing-map"},
            %{"map_slug" => deleted.slug},
            %{"map_slug" => ""},
            %{}
          ] do
        assert {:reply, %{success: false, error: "unavailable"}, ^socket} =
                 MapCoreEventHandler.handle_ui_event("change_map", body, socket)

        refute_receive {"change_map", _slug}
      end
    end
  end

  test "permission lookup returns an error for an unknown slug instead of raising" do
    {user, _character} = user_with_character()

    assert {:error, _reason} =
             MapRepo.get_by_slug_with_permissions_safely("missing-map", user)
  end

  test "map changes reject duplicate slugs without recovering them" do
    {user, character} = user_with_character()
    slug = "duplicate-map-#{System.unique_integer([:positive])}"

    drop_unique_slug_index()

    on_exit(fn ->
      Repo.query("DELETE FROM maps_v1 WHERE slug = $1", [slug])
      create_unique_slug_index()
    end)

    insert_map_directly(slug, "Duplicate One", character.id)
    insert_map_directly(slug, "Duplicate Two", character.id)
    assert count_maps_with_slug(slug) == 2

    socket = %Phoenix.LiveView.Socket{
      assigns: %{current_user: user, map_slug: "source-map"}
    }

    assert {:reply, %{success: false, error: "unavailable"}, ^socket} =
             MapCoreEventHandler.handle_ui_event(
               "change_map",
               %{"map_slug" => slug},
               socket
             )

    refute_receive {"change_map", _slug}
    assert count_maps_with_slug(slug) == 2
  end

  defp user_with_character(character_attrs \\ %{}) do
    user = insert(:user)
    character = insert(:character, Map.put(character_attrs, :user_id, user.id))
    {Ash.load!(user, :characters), character}
  end

  defp associate_map_and_acl(map, acl) do
    insert(:map_access_list, %{map_id: map.id, access_list_id: acl.id})
  end

  defp insert_map_directly(slug, name, owner_id) do
    owner_id = Ecto.UUID.dump!(owner_id)

    Repo.query!(
      """
      INSERT INTO maps_v1 (id, slug, name, owner_id, deleted, scope, inserted_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, false, 'wormholes', NOW(), NOW())
      """,
      [slug, name, owner_id]
    )
  end

  defp count_maps_with_slug(slug) do
    %{rows: [[count]]} = Repo.query!("SELECT COUNT(*) FROM maps_v1 WHERE slug = $1", [slug])
    count
  end

  defp drop_unique_slug_index do
    Repo.query!("DROP INDEX IF EXISTS maps_v1_unique_slug_index")
  end

  defp create_unique_slug_index do
    Repo.query!("""
    CREATE UNIQUE INDEX IF NOT EXISTS maps_v1_unique_slug_index
    ON maps_v1 (slug)
    """)
  end
end
