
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
            "anonymous_rate_limits": {
                  Row: {
                    "count": number,"day": string,"device_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day"?: string,"device_hash": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"device_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"badges": {
                  Row: {
                    "description": string,"id": string,"name": string,"tier": Database["public"]['Enums']["badge_tier"]
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id": string,"name": string,"tier": Database["public"]['Enums']["badge_tier"]
                  }
                  Update: {
                    "description"?: string,"id"?: string,"name"?: string,"tier"?: Database["public"]['Enums']["badge_tier"]
                  }
                  Relationships: [
                    
                  ]
                },"calendar_dates": {
                  Row: {
                    "date": string,"id": string,"post_id": string,"title": string,"type": Database["public"]['Enums']["calendar_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "date": string,"id"?: string,"post_id": string,"title": string,"type": Database["public"]['Enums']["calendar_type"]
                  }
                  Update: {
                    "date"?: string,"id"?: string,"post_id"?: string,"title"?: string,"type"?: Database["public"]['Enums']["calendar_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_dates_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calendar_dates_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"comment_likes": {
                  Row: {
                    "comment_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "comment_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comment_likes_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"comment_reports": {
                  Row: {
                    "comment_id": string,"created_at": string,"reporter_id": string,"resolved_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id": string,"created_at"?: string,"reporter_id": string,"resolved_at"?: string | null
                  }
                  Update: {
                    "comment_id"?: string,"created_at"?: string,"reporter_id"?: string,"resolved_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "comment_reports_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"gif_height": number | null,"gif_slug": string | null,"gif_still_url": string | null,"gif_title": string | null,"gif_url": string | null,"gif_width": number | null,"id": string,"is_hidden": boolean,"parent_id": string | null,"post_id": string,"removed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"gif_height"?: number | null,"gif_slug"?: string | null,"gif_still_url"?: string | null,"gif_title"?: string | null,"gif_url"?: string | null,"gif_width"?: number | null,"id"?: string,"is_hidden"?: boolean,"parent_id"?: string | null,"post_id": string,"removed_at"?: string | null
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"gif_height"?: number | null,"gif_slug"?: string | null,"gif_still_url"?: string | null,"gif_title"?: string | null,"gif_url"?: string | null,"gif_width"?: number | null,"id"?: string,"is_hidden"?: boolean,"parent_id"?: string | null,"post_id"?: string,"removed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"faq_feedback": {
                  Row: {
                    "faq_id": string,"helpful": boolean,"updated_at": string,"voter_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "faq_id": string,"helpful": boolean,"updated_at"?: string,"voter_key": string
                  }
                  Update: {
                    "faq_id"?: string,"helpful"?: boolean,"updated_at"?: string,"voter_key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"like_ledger": {
                  Row: {
                    "first_liked_at": string,"last_toggled_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "first_liked_at"?: string,"last_toggled_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "first_liked_at"?: string,"last_toggled_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "like_ledger_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "like_ledger_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "like_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "like_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"target_id": string | null,"target_label": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"target_id"?: string | null,"target_label": string,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"target_id"?: string | null,"target_label"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"payload": NonNullable<Json>,"read_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"payload"?: NonNullable<Json>,"read_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"payload"?: NonNullable<Json>,"read_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_options": {
                  Row: {
                    "id": string,"label": string,"position": number,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"label": string,"position": number,"post_id": string
                  }
                  Update: {
                    "id"?: string,"label"?: string,"position"?: number,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_options_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_options_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_votes": {
                  Row: {
                    "created_at": string,"option_id": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"option_id": string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"option_id"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_votes_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "poll_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "public_poll_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_images": {
                  Row: {
                    "alt": string,"blur_path": string | null,"height": number,"id": string,"position": number,"post_id": string,"storage_path": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"blur_path"?: string | null,"height": number,"id"?: string,"position"?: number,"post_id": string,"storage_path": string,"width": number
                  }
                  Update: {
                    "alt"?: string,"blur_path"?: string | null,"height"?: number,"id"?: string,"position"?: number,"post_id"?: string,"storage_path"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_last_like": {
                  Row: {
                    "liked_at": string,"post_id": string,"style": Database["public"]['Enums']["like_style"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "liked_at"?: string,"post_id": string,"style"?: Database["public"]['Enums']["like_style"],"user_id"?: string | null
                  }
                  Update: {
                    "liked_at"?: string,"post_id"?: string,"style"?: Database["public"]['Enums']["like_style"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_last_like_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_last_like_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_last_like_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_last_like_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_likes": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_reports": {
                  Row: {
                    "created_at": string,"post_id": string,"reporter_id": string,"resolved_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"reporter_id": string,"resolved_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"reporter_id"?: string,"resolved_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_reports_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "approved_at": string | null,"author_id": string | null,"body": string,"category": Database["public"]['Enums']["post_category"],"id": string,"is_anonymous": boolean,"is_leak": boolean,"is_pinned": boolean,"quote_of_id": string | null,"rejection_reason": Database["public"]['Enums']["rejection_reason"] | null,"reply_to_id": string | null,"scheduled_at": string | null,"search": unknown,"slug": string,"status": Database["public"]['Enums']["post_status"],"submitted_at": string,"teaser_until": string | null,"title": string | null,"tracking_code_hash": string | null,"moderation_label": string | null
                  }
                  ComputedFields: "moderation_label"
                  Insert: {
                    "approved_at"?: string | null,"author_id"?: string | null,"body": string,"category": Database["public"]['Enums']["post_category"],"id"?: string,"is_anonymous": boolean,"is_leak"?: boolean,"is_pinned"?: boolean,"quote_of_id"?: string | null,"rejection_reason"?: Database["public"]['Enums']["rejection_reason"] | null,"reply_to_id"?: string | null,"scheduled_at"?: string | null,"search"?: never,"slug": string,"status"?: Database["public"]['Enums']["post_status"],"submitted_at"?: string,"teaser_until"?: string | null,"title"?: string | null,"tracking_code_hash"?: string | null
                  }
                  Update: {
                    "approved_at"?: string | null,"author_id"?: string | null,"body"?: string,"category"?: Database["public"]['Enums']["post_category"],"id"?: string,"is_anonymous"?: boolean,"is_leak"?: boolean,"is_pinned"?: boolean,"quote_of_id"?: string | null,"rejection_reason"?: Database["public"]['Enums']["rejection_reason"] | null,"reply_to_id"?: string | null,"scheduled_at"?: string | null,"search"?: never,"slug"?: string,"status"?: Database["public"]['Enums']["post_status"],"submitted_at"?: string,"teaser_until"?: string | null,"title"?: string | null,"tracking_code_hash"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_quote_of_id_fkey"
      columns: ["quote_of_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_quote_of_id_fkey"
      columns: ["quote_of_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_reply_to_id_fkey"
      columns: ["reply_to_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_reply_to_id_fkey"
      columns: ["reply_to_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"banned_at": string | null,"banner_path": string | null,"created_at": string,"hubbe_motto": string | null,"hubbe_nickname": string | null,"hubbe_verified_at": string | null,"id": string,"is_owner": boolean,"last_active_on": string | null,"last_seen_on": string | null,"like_style": Database["public"]['Enums']["like_style"],"login_streak": number,"nick_color": Database["public"]['Enums']["nick_color"],"nick_color_from": string | null,"nick_color_to": string | null,"nickname": string,"nickname_changes_left": number,"profile_bg": string | null,"profile_bg_path": string | null,"profile_panel_bg": string | null,"role": Database["public"]['Enums']["user_role"],"suspended_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"banned_at"?: string | null,"banner_path"?: string | null,"created_at"?: string,"hubbe_motto"?: string | null,"hubbe_nickname"?: string | null,"hubbe_verified_at"?: string | null,"id": string,"is_owner"?: boolean,"last_active_on"?: string | null,"last_seen_on"?: string | null,"like_style"?: Database["public"]['Enums']["like_style"],"login_streak"?: number,"nick_color"?: Database["public"]['Enums']["nick_color"],"nick_color_from"?: string | null,"nick_color_to"?: string | null,"nickname": string,"nickname_changes_left"?: number,"profile_bg"?: string | null,"profile_bg_path"?: string | null,"profile_panel_bg"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"suspended_until"?: string | null
                  }
                  Update: {
                    "avatar_path"?: string | null,"banned_at"?: string | null,"banner_path"?: string | null,"created_at"?: string,"hubbe_motto"?: string | null,"hubbe_nickname"?: string | null,"hubbe_verified_at"?: string | null,"id"?: string,"is_owner"?: boolean,"last_active_on"?: string | null,"last_seen_on"?: string | null,"like_style"?: Database["public"]['Enums']["like_style"],"login_streak"?: number,"nick_color"?: Database["public"]['Enums']["nick_color"],"nick_color_from"?: string | null,"nick_color_to"?: string | null,"nickname"?: string,"nickname_changes_left"?: number,"profile_bg"?: string | null,"profile_bg_path"?: string | null,"profile_panel_bg"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"suspended_until"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"reposts": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reposts_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reposts_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reposts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reposts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards": {
                  Row: {
                    "id": string,"kind": string,"name": string,"value": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"kind": string,"name": string,"value"?: string | null
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"name"?: string,"value"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"sanctions": {
                  Row: {
                    "created_at": string,"expires_at": string | null,"id": string,"issued_by": string | null,"reason": string,"reason_code": Database["public"]['Enums']["sanction_reason"],"revoked_at": string | null,"revoked_by": string | null,"type": Database["public"]['Enums']["sanction_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at"?: string | null,"id"?: string,"issued_by"?: string | null,"reason"?: string,"reason_code"?: Database["public"]['Enums']["sanction_reason"],"revoked_at"?: string | null,"revoked_by"?: string | null,"type": Database["public"]['Enums']["sanction_type"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string | null,"id"?: string,"issued_by"?: string | null,"reason"?: string,"reason_code"?: Database["public"]['Enums']["sanction_reason"],"revoked_at"?: string | null,"revoked_by"?: string | null,"type"?: Database["public"]['Enums']["sanction_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sanctions_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanctions_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanctions_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanctions_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanctions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanctions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"storage_cleanup_queue": {
                  Row: {
                    "attempts": number,"bucket": string,"id": number,"path": string,"queued_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"bucket": string,"id"?: never,"path": string,"queued_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"bucket"?: string,"id"?: never,"path"?: string,"queued_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"super_likes": {
                  Row: {
                    "created_at": string,"post_id": string,"style": Database["public"]['Enums']["like_style"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"style": Database["public"]['Enums']["like_style"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"style"?: Database["public"]['Enums']["like_style"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "super_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "super_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "super_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "super_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_badges": {
                  Row: {
                    "badge_id": string,"display_order": number | null,"earned_at": string,"revoked_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": string,"display_order"?: number | null,"earned_at"?: string,"revoked_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "badge_id"?: string,"display_order"?: number | null,"earned_at"?: string,"revoked_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_badges_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_rewards": {
                  Row: {
                    "reward_id": string,"unlocked_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "reward_id": string,"unlocked_at"?: string,"user_id": string
                  }
                  Update: {
                    "reward_id"?: string,"unlocked_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_rewards_reward_id_fkey"
      columns: ["reward_id"]
isOneToOne: false
      referencedRelation: "rewards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_rewards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_rewards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "public_calendar_dates": {
                  Row: {
                    "date": string,"id": string,"post_slug": string,"title": string,"type": Database["public"]['Enums']["calendar_type"]
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"public_poll_options": {
                  Row: {
                    "id": string,"label": string,"position": number,"post_id": string,"vote_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "poll_options_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_options_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"public_post_images": {
                  Row: {
                    "alt": string,"height": number,"is_teaser": boolean | null,"path": string | null,"position": number,"post_id": string,"width": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"public_posts": {
                  Row: {
                    "activity_at": string | null,"author_avatar_path": string | null,"author_deleted": boolean | null,"author_id": string | null,"author_nick_color": Database["public"]['Enums']["nick_color"] | null,"author_nick_color_from": string | null,"author_nick_color_to": string | null,"author_nickname": string | null,"author_role": Database["public"]['Enums']["user_role"] | null,"body": string | null,"category": Database["public"]['Enums']["post_category"],"comment_count": number | null,"id": string,"is_anonymous": boolean,"is_leak": boolean,"is_pinned": boolean,"like_count": number | null,"published_at": string | null,"quote_of_id": string | null,"reply_to_id": string | null,"repost_count": number | null,"reposted_at": string | null,"reposted_by": string | null,"search": unknown,"slug": string,"teaser_until": string | null,"title": string | null,"update_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "posts_quote_of_id_fkey"
      columns: ["quote_of_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_quote_of_id_fkey"
      columns: ["quote_of_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_reply_to_id_fkey"
      columns: ["reply_to_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_reply_to_id_fkey"
      columns: ["reply_to_id"]
isOneToOne: false
      referencedRelation: "public_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"public_profiles": {
                  Row: {
                    "avatar_path": string | null,"banner_path": string | null,"created_at": string,"hubbe_motto": string | null,"hubbe_nickname": string | null,"hubbe_verified": boolean | null,"id": string,"is_suspended": boolean | null,"like_style": Database["public"]['Enums']["like_style"],"nick_color": Database["public"]['Enums']["nick_color"],"nick_color_from": string | null,"nick_color_to": string | null,"nickname": string,"profile_bg": string | null,"profile_bg_path": string | null,"profile_panel_bg": string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_path"?: string | null,"banner_path"?: string | null,"created_at"?: string | null,"hubbe_motto"?: string | null,"hubbe_nickname"?: string | null,"hubbe_verified"?: never,"id"?: string | null,"is_suspended"?: never,"like_style"?: Database["public"]['Enums']["like_style"] | null,"nick_color"?: Database["public"]['Enums']["nick_color"] | null,"nick_color_from"?: string | null,"nick_color_to"?: string | null,"nickname"?: string | null,"profile_bg"?: string | null,"profile_bg_path"?: string | null,"profile_panel_bg"?: string | null,"role"?: Database["public"]['Enums']["user_role"] | null
                         }
                        Update: {
                           "avatar_path"?: string | null,"banner_path"?: string | null,"created_at"?: string | null,"hubbe_motto"?: string | null,"hubbe_nickname"?: string | null,"hubbe_verified"?: never,"id"?: string | null,"is_suspended"?: never,"like_style"?: Database["public"]['Enums']["like_style"] | null,"nick_color"?: Database["public"]['Enums']["nick_color"] | null,"nick_color_from"?: string | null,"nick_color_to"?: string | null,"nickname"?: string | null,"profile_bg"?: string | null,"profile_bg_path"?: string | null,"profile_panel_bg"?: string | null,"role"?: Database["public"]['Enums']["user_role"] | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "apply_sanction":
{ Args: { "p_days": number,"p_details": string,"p_reason": Database["public"]['Enums']["sanction_reason"],"p_type": Database["public"]['Enums']["sanction_type"],"p_user": string }; Returns: string
                           },
"bump_anonymous_limit":
{ Args: { "p_device_hash": string,"p_limit": number }; Returns: boolean
                           },
"bump_notification":
{ Args: { "p_actor": string,"p_key": string,"p_kind": string,"p_payload": Json,"p_target": string,"p_user": string }; Returns: undefined
                           },
"can_notify":
{ Args: { "p_actor": string,"p_target": string }; Returns: boolean
                           },
"check_rate_limit":
{ Args: { "p_max": number,"p_message": string,"p_table": string,"p_time_column": string,"p_user_column": string,"p_window": string }; Returns: undefined
                           },
"claim_storage_cleanup":
{ Args: { "p_limit"?: number }; Returns: {
              "bucket": string,"id": number,"path": string
            }[]
                           },
"confirm_storage_cleanup":
{ Args: { "p_ids": (number)[] }; Returns: number
                           },
"create_leak_post":
{ Args: { "p_body": string,"p_calendar_date"?: string,"p_calendar_title"?: string,"p_calendar_type"?: Database["public"]['Enums']["calendar_type"],"p_category": Database["public"]['Enums']["post_category"],"p_publish_at"?: string,"p_slug": string,"p_teaser_until"?: string,"p_title": string }; Returns: string
                           },
"current_role_is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"current_role_is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"current_user_is_owner":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"delete_post":
{ Args: { "p_post": string }; Returns: undefined
                           },
"dismiss_post_reports":
{ Args: { "p_post": string }; Returns: undefined
                           },
"evaluate_progress":
{ Args: { "p_user": string }; Returns: undefined
                           },
"give_super_like":
{ Args: { "target_post": string }; Returns: number
                           },
"grant_badge":
{ Args: { "p_badge": string,"p_user": string }; Returns: undefined
                           },
"mentioned_profiles":
{ Args: { "p_text": string }; Returns: string[]
                           },
"moderate_post":
{ Args: { "p_body"?: string,"p_decision": string,"p_post": string,"p_reason"?: Database["public"]['Enums']["rejection_reason"] }; Returns: undefined
                           },
"moderation_label":
{ Args: { "p_post": Omit<Database["public"]['Tables']["posts"]['Row'], Database["public"]['Tables']["posts"]['ComputedFields']> }; Returns: string
                           },
"publish_staff_post":
{ Args: { "p_post": string }; Returns: string
                           },
"register_activity":
{ Args: { "p_user": string }; Returns: undefined
                           },
"resolve_comment_reports":
{ Args: { "p_comment": string,"p_remove": boolean }; Returns: undefined
                           },
"revoke_sanction":
{ Args: { "p_sanction": string }; Returns: undefined
                           },
"search_posts":
{ Args: { "term": string }; Returns: {
              "activity_at": string | null,
"author_avatar_path": string | null,
"author_deleted": boolean | null,
"author_id": string | null,
"author_nick_color": Database["public"]['Enums']["nick_color"] | null,
"author_nick_color_from": string | null,
"author_nick_color_to": string | null,
"author_nickname": string | null,
"author_role": Database["public"]['Enums']["user_role"] | null,
"body": string | null,
"category": Database["public"]['Enums']["post_category"],
"comment_count": number | null,
"id": string,
"is_anonymous": boolean,
"is_leak": boolean,
"is_pinned": boolean,
"like_count": number | null,
"published_at": string | null,
"quote_of_id": string | null,
"reply_to_id": string | null,
"repost_count": number | null,
"reposted_at": string | null,
"reposted_by": string | null,
"search": unknown,
"slug": string,
"teaser_until": string | null,
"title": string | null,
"update_count": number | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "public_posts"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_badge_order":
{ Args: { "p_badges": (string)[] }; Returns: undefined
                           },
"set_member_role":
{ Args: { "p_profile_id": string,"p_role": Database["public"]['Enums']["user_role"] }; Returns: undefined
                           },
"show_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"show_trgm":
{ Args: { "": string }; Returns: (string)[]
                           },
"super_likes_left":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"unaccent":
{ Args: { "": string }; Returns: string
                           },
"unbump_notification":
{ Args: { "p_actor": string,"p_key": string,"p_kind": string,"p_replacement": string,"p_target": string,"p_user": string }; Returns: undefined
                           },
"undo_moderation":
{ Args: { "p_post": string }; Returns: undefined
                           }
          }
          Enums: {
            "badge_tier": "bronze"|"silver"|"gold"|"rare","calendar_type": "rare"|"launch"|"event"|"meeting","like_style": "default"|"blue_heart"|"leak_magnifier"|"animated"|"founder","nick_color": "default"|"blue"|"mint"|"special"|"staff"|"custom"|"glow"|"gradient","post_category": "event"|"controversy"|"bug"|"rare"|"featured_room"|"other","post_status": "new"|"in_review"|"approved"|"rejected","rejection_reason": "personal_data"|"offense"|"spam"|"off_topic"|"illegible_image","sanction_reason": "personal_data"|"offense"|"scam"|"spam"|"inappropriate"|"exploit"|"farm"|"other","sanction_type": "notice"|"warning"|"suspension"|"ban","user_role": "member"|"editor"|"admin"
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
            "badge_tier": ["bronze", "silver", "gold", "rare"],"calendar_type": ["rare", "launch", "event", "meeting"],"like_style": ["default", "blue_heart", "leak_magnifier", "animated", "founder"],"nick_color": ["default", "blue", "mint", "special", "staff", "custom", "glow", "gradient"],"post_category": ["event", "controversy", "bug", "rare", "featured_room", "other"],"post_status": ["new", "in_review", "approved", "rejected"],"rejection_reason": ["personal_data", "offense", "spam", "off_topic", "illegible_image"],"sanction_reason": ["personal_data", "offense", "scam", "spam", "inappropriate", "exploit", "farm", "other"],"sanction_type": ["notice", "warning", "suspension", "ban"],"user_role": ["member", "editor", "admin"]
          }
        }
} as const
