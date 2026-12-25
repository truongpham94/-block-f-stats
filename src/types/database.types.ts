
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "user_id": string
                  }
                  Update: {
                    "user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"match_notes": {
                  Row: {
                    "match_id": string,"notes": string
                  }
                  ComputedFields: never
                  Insert: {
                    "match_id": string,"notes": string
                  }
                  Update: {
                    "match_id"?: string,"notes"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_notes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"match_players": {
                  Row: {
                    "assists": number,"goals": number,"goals_conceded": number | null,"id": string,"match_id": string,"match_team_id": string,"minutes_played": number | null,"player_id": string,"red_cards": number,"yellow_cards": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assists"?: number,"goals"?: number,"goals_conceded"?: number | null,"id"?: string,"match_id": string,"match_team_id": string,"minutes_played"?: number | null,"player_id": string,"red_cards"?: number,"yellow_cards"?: number
                  }
                  Update: {
                    "assists"?: number,"goals"?: number,"goals_conceded"?: number | null,"id"?: string,"match_id"?: string,"match_team_id"?: string,"minutes_played"?: number | null,"player_id"?: string,"red_cards"?: number,"yellow_cards"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_players_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_players_match_team_id_match_id_fkey"
      columns: ["match_team_id","match_id"]
isOneToOne: false
      referencedRelation: "match_teams"
      referencedColumns: ["id","match_id"]
    },{
      foreignKeyName: "match_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"match_teams": {
                  Row: {
                    "captain_id": string | null,"color": Database["public"]['Enums']["team_color"],"id": string,"match_id": string,"own_goals_received": number,"score": number
                  }
                  ComputedFields: never
                  Insert: {
                    "captain_id"?: string | null,"color": Database["public"]['Enums']["team_color"],"id"?: string,"match_id": string,"own_goals_received": number,"score": number
                  }
                  Update: {
                    "captain_id"?: string | null,"color"?: Database["public"]['Enums']["team_color"],"id"?: string,"match_id"?: string,"own_goals_received"?: number,"score"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_teams_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_teams_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "created_at": string,"id": string,"played_on": string,"season_id": string,"status": Database["public"]['Enums']["match_status"],"updated_at": string,"venue": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"played_on": string,"season_id": string,"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string,"venue"?: string | null,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"played_on"?: string,"season_id"?: string,"status"?: Database["public"]['Enums']["match_status"],"updated_at"?: string,"venue"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"id": string,"is_active": boolean,"is_deleted": boolean,"is_guest": boolean,"jersey_number": number | null,"name": string,"position": Database["public"]['Enums']["player_position"] | null,"slug": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_deleted"?: boolean,"is_guest"?: boolean,"jersey_number"?: number | null,"name": string,"position"?: Database["public"]['Enums']["player_position"] | null,"slug": string,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_deleted"?: boolean,"is_guest"?: boolean,"jersey_number"?: number | null,"name"?: string,"position"?: Database["public"]['Enums']["player_position"] | null,"slug"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"seasons": {
                  Row: {
                    "ends_on": string,"id": string,"name": string,"starts_on": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_on": string,"id"?: string,"name": string,"starts_on": string,"year": number
                  }
                  Update: {
                    "ends_on"?: string,"id"?: string,"name"?: string,"starts_on"?: string,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "published_appearances": {
                  Row: {
                    "assists": number,"contribution_rate": number | null,"goals": number,"is_captain": boolean | null,"match_id": string,"opponent_captain_id": string | null,"opponent_score": number,"outcome": Database["public"]['Enums']["match_outcome"] | null,"played_on": string,"player_id": string,"red_cards": number,"team_captain_id": string | null,"team_color": Database["public"]['Enums']["team_color"],"team_score": number,"yellow_cards": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "match_players_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_teams_captain_id_fkey"
      columns: ["opponent_captain_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_teams_captain_id_fkey"
      columns: ["team_captain_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "cleanup_replaced_demo_metadata":
{ Args: Record<PropertyKey, never>; Returns: {
              "deleted_creation_receipts": number,"deleted_seasons": number
            }[]
                           },
"delete_match":
{ Args: { "expected_version": number,"match_id": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"replace_demo_dataset_with_roster":
{ Args: { "roster": Json }; Returns: {
              "deleted_matches": number,"deleted_players": number,"inserted_players": number
            }[]
                           },
"report_snapshot":
{ Args: { "from_date": string,"to_date": string }; Returns: Json
                           },
"save_match":
{ Args: { "expected_version"?: number,"payload": Json }; Returns: string
                           },
"save_player":
{ Args: { "expected_version"?: number,"payload": Json }; Returns: string
                           },
"set_player_deleted":
{ Args: { "deleted": boolean,"expected_version": number,"player_id": string }; Returns: boolean
                           },
"stats_club":
{ Args: { "from_date": string,"to_date": string }; Returns: {
              "assists": number,"goals": number,"matches": number,"players": number
            }[]
                           },
"stats_goalkeepers":
{ Args: { "from_date": string,"to_date": string }; Returns: {
              "clean_sheets": number,"goals_conceded": number,"goals_conceded_per_match": number,"matches_recorded": number,"minutes_played": number,"player_id": string
            }[]
                           },
"stats_players":
{ Args: { "from_date": string,"to_date": string }; Returns: {
              "appearances": number,"appearances_rank": number,"assisting_matches": number,"assists": number,"assists_per_match": number,"assists_rank": number,"avatar_path": string,"braces": number,"captain_appearances": number,"captain_assists": number,"captain_contributions_per_match": number,"captain_draws": number,"captain_goal_difference": number,"captain_goals": number,"captain_goals_against": number,"captain_goals_for": number,"captain_highlight_rank": number,"captain_losses": number,"captain_points": number,"captain_points_per_match": number,"captain_rank": number,"captain_team_goals_per_match": number,"captain_win_rate": number,"captain_wins": number,"cards_per_match": number,"contribution_rate": number,"contributions_per_match": number,"draws": number,"goal_contribution": number,"goals": number,"goals_per_match": number,"goals_rank": number,"hat_tricks": number,"is_active": boolean,"jersey_number": number,"losses": number,"name": string,"non_captain_appearances": number,"non_captain_win_rate": number,"non_captain_wins": number,"player_id": string,"position": Database["public"]['Enums']["player_position"],"red_cards": number,"red_cards_rank": number,"scoring_matches": number,"scoring_rate": number,"slug": string,"win_rate": number,"wins": number,"yellow_cards": number,"yellow_cards_rank": number
            }[]
                           }
          }
          Enums: {
            "match_outcome": "win"|"draw"|"loss","match_status": "draft"|"published","player_position": "goalkeeper"|"defender"|"midfielder"|"forward","team_color": "red"|"blue"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "match_outcome": ["win", "draw", "loss"],"match_status": ["draft", "published"],"player_position": ["goalkeeper", "defender", "midfielder", "forward"],"team_color": ["red", "blue"]
          }
        }
} as const
