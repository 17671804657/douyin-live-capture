/**
 * 抖音直播间 Protobuf 解码器
 * 由 proto2js.py 自动生成
 * 消息定义来源: jwwsjlm/douyinLive
 * 零依赖，可直接在浏览器 content script 使用
 */

// ========== 字段映射表 ==========

const PROTO_SCHEMAS = {
  "PushFrame": {
    "fullName": "new_douyin.Webcast.Im.PushFrame",
    "fields": [
      {
        "n": 1,
        "name": "SeqID",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "LogID",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "service",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "method",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "headers",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "PushHeader"
      },
      {
        "n": 6,
        "name": "payload_encoding",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "payload_type",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "payload",
        "type": "\"bytes\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "LodIDNew",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "Response": {
    "fullName": "new_douyin.Webcast.Im.Response",
    "fields": [
      {
        "n": 1,
        "name": "messages",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Message"
      },
      {
        "n": 2,
        "name": "cursor",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "fetch_interval",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "now",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "internal_ext",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "fetch_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "route_params",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "RouteParamsEntry"
      },
      {
        "n": 8,
        "name": "heartbeat_duration",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "need_ack",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "push_server",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 11,
        "name": "live_cursor",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "history_no_more",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "proxy_server",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 14,
        "name": "push_server_v2",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "Message": {
    "fullName": "new_douyin.Webcast.Im.Message",
    "fields": [
      {
        "n": 1,
        "name": "method",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "payload",
        "type": "\"bytes\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "msg_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "msg_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "offset",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "need_wrds_store",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "wrds_version",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "wrds_sub_key",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "message_extra",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "MessageExtraEntry"
      },
      {
        "n": 10,
        "name": "tenant_id",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "PushHeader": {
    "fullName": "new_douyin.Webcast.Im.PushHeader",
    "fields": [
      {
        "n": 1,
        "name": "key",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "value",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "ChatMessage": {
    "fullName": "new_douyin.Webcast.Im.ChatMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 3,
        "name": "content",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "visible_to_sender",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "background_image",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 6,
        "name": "full_screen_text_color",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "background_image_v2",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 9,
        "name": "public_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaCommon"
      },
      {
        "n": 10,
        "name": "gift_image",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 11,
        "name": "agree_msg_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "priority_level",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "landscape_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "LandscapeAreaCommon"
      },
      {
        "n": 15,
        "name": "event_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 16,
        "name": "send_review",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 17,
        "name": "from_intercom",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 18,
        "name": "intercom_hide_user_card",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 19,
        "name": "chat_tags",
        "type": "\"int32\"",
        "repeated": true
      },
      {
        "n": 20,
        "name": "chat_by",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 21,
        "name": "individual_chat_priority",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 40,
        "name": "rtf_content",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Text"
      },
      {
        "n": 41,
        "name": "rtf_content_v2",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Text"
      },
      {
        "n": 200,
        "name": "model_info",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "ModelInfoEntry"
      }
    ]
  },
  "GiftMessage": {
    "fullName": "new_douyin.Webcast.Im.GiftMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "gift_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "fan_ticket_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "group_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "repeat_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "combo_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 8,
        "name": "to_user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 9,
        "name": "repeat_end",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "text_effect",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "TextEffect"
      },
      {
        "n": 11,
        "name": "group_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "income_taskgifts",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "room_fan_ticket_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 14,
        "name": "priority",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftIMPriority"
      },
      {
        "n": 15,
        "name": "gift",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftStruct"
      },
      {
        "n": 16,
        "name": "log_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 17,
        "name": "send_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 18,
        "name": "public_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaCommon"
      },
      {
        "n": 19,
        "name": "tray_display_text",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Text"
      },
      {
        "n": 20,
        "name": "banned_display_effects",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 21,
        "name": "tray_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftTrayInfo"
      },
      {
        "n": 24,
        "name": "asset_effect_mix_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AssetEffectMixInfo"
      },
      {
        "n": 25,
        "name": "display_for_self",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 26,
        "name": "interact_gift_info",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 27,
        "name": "diy_item_info",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 28,
        "name": "min_asset_set",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 29,
        "name": "total_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 30,
        "name": "client_gift_source",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 31,
        "name": "anchor_gift",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AnchorGiftData"
      },
      {
        "n": 32,
        "name": "to_user_ids",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 33,
        "name": "send_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 34,
        "name": "force_display_effects",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 35,
        "name": "trace_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 36,
        "name": "effect_display_ts",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 37,
        "name": "send_together",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "SendTogether"
      },
      {
        "n": 38,
        "name": "extra_effect",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "ExtraEffect"
      },
      {
        "n": 39,
        "name": "room_hot_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "RoomHotInfo"
      },
      {
        "n": 40,
        "name": "GiftPlayParam",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 41,
        "name": "multi_send_effect_level",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 42,
        "name": "series_gift_data",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "SeriesPlayGift"
      },
      {
        "n": 43,
        "name": "use_room_message",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 44,
        "name": "count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 45,
        "name": "video_linkmic_room_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 5000,
        "name": "to_openids",
        "type": "\"string\"",
        "repeated": true
      }
    ]
  },
  "MemberMessage": {
    "fullName": "new_douyin.Webcast.Im.MemberMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 3,
        "name": "member_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "operator",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 5,
        "name": "is_set_to_admin",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "is_top_user",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "rank_score",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "top_user_no",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "enter_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "action",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 11,
        "name": "action_description",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "user_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "effect_config",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "EffectConfig"
      },
      {
        "n": 14,
        "name": "pop_str",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 15,
        "name": "enter_effect_config",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "EffectConfig"
      },
      {
        "n": 16,
        "name": "background_image",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 17,
        "name": "background_image_v2",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 18,
        "name": "anchor_display_text",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Text"
      },
      {
        "n": 19,
        "name": "public_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaCommon"
      },
      {
        "n": 20,
        "name": "user_enter_tip_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 21,
        "name": "anchor_enter_tip_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 22,
        "name": "buried_point",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "BuriedPointEntry"
      },
      {
        "n": 23,
        "name": "alternative_effect_config",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "AlternativeEffectConfigEntry"
      },
      {
        "n": 24,
        "name": "pico_enter_effect_config",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PicoEffectConfig"
      },
      {
        "n": 25,
        "name": "unset_admin_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 26,
        "name": "enter_redirect_from",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5000,
        "name": "user_open_id",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "LikeMessage": {
    "fullName": "new_douyin.Webcast.Im.LikeMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "total",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "color",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 6,
        "name": "icon",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "double_like_detail",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "DoubleLikeDetail"
      },
      {
        "n": 8,
        "name": "display_control_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "DisplayControlInfo"
      },
      {
        "n": 9,
        "name": "linkmic_guest_uid",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "scene",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 11,
        "name": "pico_display_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PicoDisplayInfo"
      },
      {
        "n": 12,
        "name": "public_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaCommon"
      }
    ]
  },
  "SocialMessage": {
    "fullName": "new_douyin.Webcast.Im.SocialMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "user",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "User"
      },
      {
        "n": 3,
        "name": "share_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "action",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "share_target",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "follow_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "public_area_common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaCommon"
      },
      {
        "n": 8,
        "name": "share_total_count",
        "type": "\"uint64\"",
        "repeated": false
      }
    ]
  },
  "RoomStatsMessage": {
    "fullName": "new_douyin.Webcast.Im.RoomStatsMessage",
    "fields": [
      {
        "n": 1,
        "name": "common",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Common"
      },
      {
        "n": 2,
        "name": "display_short",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "display_middle",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "display_long",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "display_value",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "display_version",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "incremental",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "is_hidden",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "total",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "display_type",
        "type": "\"uint64\"",
        "repeated": false
      }
    ]
  },
  "User": {
    "fullName": "new_douyin.Webcast.Data.User",
    "fields": [
      {
        "n": 1,
        "name": "id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "short_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "nickname",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "gender",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "signature",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "level",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "birthday",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "telephone",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "avatar_thumb",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 10,
        "name": "avatar_medium",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 11,
        "name": "avatar_large",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 12,
        "name": "verified",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "experience",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 14,
        "name": "city",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 15,
        "name": "status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 16,
        "name": "create_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 17,
        "name": "modify_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 18,
        "name": "secret",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 19,
        "name": "share_qrcode_uri",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 20,
        "name": "income_share_percent",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 21,
        "name": "badge_image_list",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Image"
      },
      {
        "n": 22,
        "name": "follow_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "FollowInfo"
      },
      {
        "n": 23,
        "name": "pay_grade",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PayGrade"
      },
      {
        "n": 24,
        "name": "fans_club",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "FansClub"
      },
      {
        "n": 25,
        "name": "border",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Border"
      },
      {
        "n": 26,
        "name": "special_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 27,
        "name": "avatar_border",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 28,
        "name": "medal",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 29,
        "name": "real_time_icons",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Image"
      },
      {
        "n": 30,
        "name": "new_real_time_icons",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Image"
      },
      {
        "n": 31,
        "name": "top_vip_no",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 32,
        "name": "user_attr",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserAttr"
      },
      {
        "n": 33,
        "name": "own_room",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "OwnRoom"
      },
      {
        "n": 34,
        "name": "pay_score",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 35,
        "name": "ticket_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 36,
        "name": "anchor_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AnchorInfo"
      },
      {
        "n": 37,
        "name": "link_mic_stats",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 38,
        "name": "display_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 39,
        "name": "with_commerce_permission",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 40,
        "name": "with_fusion_shop_entry",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 41,
        "name": "total_recharge_diamond_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 42,
        "name": "webcast_anchor_level",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AnchorLevel"
      },
      {
        "n": 43,
        "name": "verified_content",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 44,
        "name": "author_stats",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AuthorStats"
      },
      {
        "n": 45,
        "name": "top_fans",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "User"
      },
      {
        "n": 46,
        "name": "sec_uid",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 47,
        "name": "user_role",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 48,
        "name": "xigua_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "XiguaParams"
      },
      {
        "n": 49,
        "name": "activity_reward",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "ActivityInfo"
      },
      {
        "n": 50,
        "name": "noble_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "NobleLevelInfo"
      },
      {
        "n": 51,
        "name": "brotherhood_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "BrotherhoodInfo"
      },
      {
        "n": 52,
        "name": "personal_card",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 53,
        "name": "authentication_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AuthenticationInfo"
      },
      {
        "n": 54,
        "name": "authorization_info",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 55,
        "name": "adversary_authorization_info",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 56,
        "name": "poi_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PoiInfo"
      },
      {
        "n": 57,
        "name": "media_badge_image_list",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Image"
      },
      {
        "n": 58,
        "name": "adversary_user_status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 59,
        "name": "user_vip_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserVIPInfo"
      },
      {
        "n": 60,
        "name": "commerce_webcast_config_ids",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 61,
        "name": "badge_image_list_v2",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "Image"
      },
      {
        "n": 62,
        "name": "industry_certification",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "IndustryCertification"
      },
      {
        "n": 63,
        "name": "location_city",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 64,
        "name": "fans_group_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "FansGroupInfo"
      },
      {
        "n": 65,
        "name": "remark_name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 66,
        "name": "mystery_man",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 67,
        "name": "web_rid",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 68,
        "name": "desensitized_nickname",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 69,
        "name": "j_accredit_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "JAccreditInfo"
      },
      {
        "n": 70,
        "name": "subscribe",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Subscribe"
      },
      {
        "n": 71,
        "name": "is_anonymous",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 72,
        "name": "consume_diamond_level",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 73,
        "name": "webcast_uid",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 74,
        "name": "profile_style_params",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "ProfileStyleParams"
      },
      {
        "n": 75,
        "name": "user_dress_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserDressInfo"
      },
      {
        "n": 76,
        "name": "biz_relation",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "BizRelation"
      },
      {
        "n": 77,
        "name": "member_entrance_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "MemberEntranceInfo"
      },
      {
        "n": 78,
        "name": "public_area_badge_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "PublicAreaBadgeInfo"
      },
      {
        "n": 79,
        "name": "extra_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "ExtraInfo"
      },
      {
        "n": 80,
        "name": "user_setting_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserSettingInfo"
      },
      {
        "n": 81,
        "name": "public_area_oper_freq",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 82,
        "name": "user_permission_grant_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserPermissionGrant"
      },
      {
        "n": 83,
        "name": "user_canceled",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1001,
        "name": "allow_be_located",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1002,
        "name": "allow_find_by_contacts",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1003,
        "name": "allow_others_download_video",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1004,
        "name": "allow_others_download_when_sharing_video",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1005,
        "name": "allow_share_show_profile",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1006,
        "name": "allow_show_in_gossip",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1007,
        "name": "allow_show_my_action",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1008,
        "name": "allow_strange_comment",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1009,
        "name": "allow_unfollower_comment",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1010,
        "name": "allow_use_linkmic",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1011,
        "name": "anchor_level",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "AnchorLevel"
      },
      {
        "n": 1012,
        "name": "avatar_jpg",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 1013,
        "name": "bg_img_url",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1014,
        "name": "birthday_description",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1015,
        "name": "birthday_valid",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1016,
        "name": "block_status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1017,
        "name": "comment_restrict",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1018,
        "name": "constellation",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1019,
        "name": "disable_ichat",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1020,
        "name": "enable_ichat_img",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 1021,
        "name": "exp",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1022,
        "name": "fan_ticket_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 1023,
        "name": "fold_stranger_chat",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1024,
        "name": "follow_status",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 1025,
        "name": "hotsoon_verified",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1026,
        "name": "hotsoon_verified_reason",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1027,
        "name": "ichat_restrict_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1028,
        "name": "id_str",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1029,
        "name": "is_follower",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1030,
        "name": "is_following",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1031,
        "name": "need_profile_guide",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1032,
        "name": "pay_scores",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 1033,
        "name": "push_comment_status",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1034,
        "name": "push_digg",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1035,
        "name": "push_follow",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1036,
        "name": "push_friend_action",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1037,
        "name": "push_ichat",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1038,
        "name": "push_status",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1039,
        "name": "push_video_post",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1040,
        "name": "push_video_recommend",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1041,
        "name": "stats",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserStats"
      },
      {
        "n": 1042,
        "name": "verified_mobile",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1043,
        "name": "verified_reason",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1044,
        "name": "with_car_management_permission",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 1045,
        "name": "age_range",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1046,
        "name": "watch_duration_month",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 1047,
        "name": "foreign_user",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 1048,
        "name": "bottom_entry",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "BottomEntry"
      },
      {
        "n": 5000,
        "name": "user_open_id",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 5001,
        "name": "host_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "OpenHostInfo"
      }
    ]
  },
  "GiftStruct": {
    "fullName": "new_douyin.Webcast.Data.GiftStruct",
    "fields": [
      {
        "n": 1,
        "name": "image",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 2,
        "name": "describe",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "notify",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "duration",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5,
        "name": "id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "fansclub_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftStructFansClubInfo"
      },
      {
        "n": 7,
        "name": "for_linkmic",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "doodle",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "for_fansclub",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "combo",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 11,
        "name": "type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "diamond_count",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "is_displayed_on_panel",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 14,
        "name": "primary_effect_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 15,
        "name": "gift_label_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 16,
        "name": "name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 17,
        "name": "region",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 18,
        "name": "manual",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 19,
        "name": "for_custom",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 20,
        "name": "special_effects",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "SpecialEffectsEntry"
      },
      {
        "n": 21,
        "name": "icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 22,
        "name": "action_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 23,
        "name": "watermelon_seeds",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 24,
        "name": "gold_effect",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 25,
        "name": "subs",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "LuckyMoneyGiftMeta"
      },
      {
        "n": 26,
        "name": "golden_beans",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 27,
        "name": "honor_level",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 28,
        "name": "item_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 29,
        "name": "scheme_url",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 30,
        "name": "gift_operation",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftPanelOperation"
      },
      {
        "n": 31,
        "name": "event_name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 32,
        "name": "noble_level",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 33,
        "name": "guide_url",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 34,
        "name": "punish_medicine",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 35,
        "name": "for_portal",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 36,
        "name": "business_text",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 37,
        "name": "cny_gift",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 38,
        "name": "app_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 39,
        "name": "vip_level",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 40,
        "name": "is_gray",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 41,
        "name": "gray_scheme_url",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 42,
        "name": "gift_scene",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 43,
        "name": "gift_banner",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftBanner"
      },
      {
        "n": 44,
        "name": "trigger_words",
        "type": "\"string\"",
        "repeated": true
      },
      {
        "n": 45,
        "name": "gift_buff_infos",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "GiftBuffInfo"
      },
      {
        "n": 46,
        "name": "for_first_recharge",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 47,
        "name": "dynamic_img_for_selected",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 48,
        "name": "after_send_action",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 49,
        "name": "gift_offline_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 50,
        "name": "top_bar_text",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 51,
        "name": "top_right_avatar",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 52,
        "name": "banner_scheme_url",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 53,
        "name": "is_locked",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 54,
        "name": "req_extra_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 55,
        "name": "asset_ids",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 56,
        "name": "gift_preview_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftPreviewInfo"
      },
      {
        "n": 57,
        "name": "gift_tip",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftTip"
      },
      {
        "n": 58,
        "name": "need_sweep_light_count",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 59,
        "name": "group_info",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "GiftGroupInfo"
      },
      {
        "n": 60,
        "name": "bottom_text",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Text"
      },
      {
        "n": 61,
        "name": "mystery_shop_status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 62,
        "name": "optional_asset_ids",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 63,
        "name": "disable_wish_list",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 64,
        "name": "gift_msg_board",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftMsgBoard"
      },
      {
        "n": 65,
        "name": "emoji_interact_resource",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "EmojiInteractResource"
      },
      {
        "n": 66,
        "name": "tray_dynamic_img_flippable",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 67,
        "name": "pico_show_action",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 68,
        "name": "selected_dynamic_effect",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 69,
        "name": "gift_touch_label",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftTouchLabel"
      },
      {
        "n": 70,
        "name": "unselected_bottom_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftUnselectedBottomInfo"
      },
      {
        "n": 71,
        "name": "gift_confirm_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GiftConfirmInfo"
      },
      {
        "n": 72,
        "name": "biz_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 73,
        "name": "biz_item",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GoodsBizItem"
      },
      {
        "n": 74,
        "name": "webp_image",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 75,
        "name": "gift_source",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 76,
        "name": "required_assets",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 77,
        "name": "selected_label",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 78,
        "name": "sort_score",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 79,
        "name": "topic_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 80,
        "name": "sort_extra",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  },
  "PayGrade": {
    "fullName": "new_douyin.Webcast.Data.User.PayGrade",
    "fields": [
      {
        "n": 1,
        "name": "total_diamond_count",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "diamond_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 3,
        "name": "name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 5,
        "name": "next_name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 6,
        "name": "level",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "next_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 8,
        "name": "next_diamond",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "now_diamond",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 10,
        "name": "this_grade_min_diamond",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 11,
        "name": "this_grade_max_diamond",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 12,
        "name": "pay_diamond_bak",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 13,
        "name": "grade_describe",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 14,
        "name": "grade_icon_list",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "GradeIcon"
      },
      {
        "n": 15,
        "name": "screen_chat_type",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 16,
        "name": "im_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 17,
        "name": "im_icon_with_level",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 18,
        "name": "live_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 19,
        "name": "new_im_icon_with_level",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 20,
        "name": "new_live_icon",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 21,
        "name": "upgrade_need_consume",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 22,
        "name": "next_privileges",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 23,
        "name": "background",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 24,
        "name": "background_back",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 25,
        "name": "score",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 26,
        "name": "buff_info",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "GradeBuffInfo"
      },
      {
        "n": 27,
        "name": "grade_describe_shining",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 28,
        "name": "in_rebirth",
        "type": "\"bool\"",
        "repeated": false
      },
      {
        "n": 29,
        "name": "recent_consume_badge",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 1001,
        "name": "grade_banner",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 1002,
        "name": "profile_dialog_bg",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      },
      {
        "n": 1003,
        "name": "profile_dialog_bg_back",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "Image"
      }
    ]
  },
  "FansClub": {
    "fullName": "new_douyin.Webcast.Data.User.FansClub",
    "fields": [
      {
        "n": 1,
        "name": "data",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "FansClubData"
      },
      {
        "n": 2,
        "name": "prefer_data",
        "type": "\"message\"",
        "repeated": true,
        "msgName": "PreferDataEntry"
      }
    ]
  },
  "FansClubData": {
    "fullName": "new_douyin.Webcast.Data.User.FansClub.FansClubData",
    "fields": [
      {
        "n": 1,
        "name": "club_name",
        "type": "\"string\"",
        "repeated": false
      },
      {
        "n": 2,
        "name": "level",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 3,
        "name": "user_fans_club_status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 4,
        "name": "badge",
        "type": "\"message\"",
        "repeated": false,
        "msgName": "UserBadge"
      },
      {
        "n": 5,
        "name": "available_gift_ids",
        "type": "\"uint64\"",
        "repeated": true
      },
      {
        "n": 6,
        "name": "anchor_id",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 7,
        "name": "badge_type",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 8,
        "name": "user_guard_status",
        "type": "\"int32\"",
        "repeated": false
      },
      {
        "n": 9,
        "name": "guard_expired_time",
        "type": "\"uint64\"",
        "repeated": false
      },
      {
        "n": 5000,
        "name": "anchor_open_id",
        "type": "\"string\"",
        "repeated": false
      }
    ]
  }
};

// ========== Wire Type 解码器 ==========

/**
 * 读取 varint 编码的整数
 *
 * 注意：不能使用 `value |= (byte & 0x7f) << shift` 位运算——
 * JS 位运算只作用于 32 位，uint64 字段（msg_id/uid/gift_id 等）
 * 超过 2^31 会溢出成负数（已知 bug H1）。
 * 改用算术累加，支持到 Number.MAX_SAFE_INTEGER (2^53)。
 *
 * @param {buffer: Uint8Array, pos: number} ctx
 * @returns {value: number, length: number}
 */
function readVarint(buf, pos) {
    let value = 0;
    let shift = 0;
    let length = 0;
    while (true) {
        if (pos >= buf.length) break;
        const byte = buf[pos++];
        length++;
        value += (byte & 0x7f) * Math.pow(2, shift);
        shift += 7;
        if (!(byte & 0x80)) break;
    }
    return { value, length, endPos: pos };
}

/**
 * 读取一个 tag 字节 (field_number << 3 | wire_type)
 * @returns {fieldNumber: number, wireType: number, length: number}
 */
function readTag(buf, pos) {
    const { value, length, endPos } = readVarint(buf, pos);
    return {
        fieldNumber: value >>> 3,
        wireType: value & 0x07,
        length,
        endPos
    };
}

/**
 * 将 Uint8Array 切片解码为 UTF-8 字符串
 */
function bytesToStr(bytes, start, end) {
    const slice = bytes.slice(start, end);
    const decoder = new TextDecoder('utf-8', { fatal: false });
    return decoder.decode(slice);
}

/**
 * 通用 protobuf 解码器
 * @param {Uint8Array} buf       - 原始字节
 * @param {number} start          - 起始位置
 * @param {number} end            - 结束位置
 * @param {object} schema         - 字段映射表 (messages[name].fields)
 * @param {object} messagePool    - 所有消息 schema 的引用 ["name" -> fields]
 * @param {number} maxDepth       - 最大递归深度
 */
function decodeProto(buf, start, end, schema, messagePool, maxDepth) {
    if (maxDepth === undefined) maxDepth = 8;
    if (maxDepth <= 0) return {};

    const result = {};
    let pos = start;

    while (pos < end) {
        const tag = readTag(buf, pos);
        pos = tag.endPos;

        const field = schema[tag.fieldNumber];
        if (!field) {
            // 跳过未知字段
            if (tag.wireType === 0) {
                const v = readVarint(buf, pos);
                pos = v.endPos;
            } else if (tag.wireType === 2) {
                const len = readVarint(buf, pos);
                pos = len.endPos + len.value;
            } else if (tag.wireType === 5) {
                pos += 4;
            } else if (tag.wireType === 1) {
                pos += 8;
            } else {
                break;
            }
            continue;
        }

        if (field.type === '"string"') {
            const len = readVarint(buf, pos);
            pos = len.endPos;
            result[field.name] = bytesToStr(buf, pos, pos + len.value);
            pos += len.value;
        } else if (field.type === '"bytes"') {
            const len = readVarint(buf, pos);
            pos = len.endPos;
            result[field.name] = buf.slice(pos, pos + len.value);
            pos += len.value;
        } else if (field.type === '"message"') {
            const len = readVarint(buf, pos);
            pos = len.endPos;
            const innerSchema = messagePool[field.msgName || field.name];
            if (innerSchema && field.repeated) {
                if (!result[field.name]) result[field.name] = [];
                result[field.name].push(decodeProto(buf, pos, pos + len.value, innerSchema, messagePool, maxDepth - 1));
            } else if (innerSchema) {
                result[field.name] = decodeProto(buf, pos, pos + len.value, innerSchema, messagePool, maxDepth - 1);
            } else {
                // 未定义的子消息，跳过
            }
            pos += len.value;
        } else {
            // 数值类型 (varint, fixed32, fixed64)
            if (tag.wireType === 0) {
                const v = readVarint(buf, pos);
                pos = v.endPos;
                result[field.name] = v.value;
            } else if (tag.wireType === 5) {
                // fixed32
                result[field.name] = (buf[pos] | buf[pos+1] << 8 | buf[pos+2] << 16 | buf[pos+3] << 24) >>> 0;
                pos += 4;
            } else if (tag.wireType === 1) {
                // fixed64 — 简化为低 32 位
                result[field.name] = (buf[pos] | buf[pos+1] << 8 | buf[pos+2] << 16 | buf[pos+3] << 24) >>> 0;
                pos += 8;
            }
        }
    }

    return result;
}

/** 构建字段索引表 (message_name → {fieldNumber: fieldInfo}) */
function buildFieldIndex() {
    const index = {};
    for (const [name, schema] of Object.entries(PROTO_SCHEMAS)) {
        const fields = {};
        for (const f of schema.fields) {
            fields[f.n] = f;
        }
        index[name] = fields;
    }
    return index;
}

const FIELD_INDEX = buildFieldIndex();

// ========== 便捷解码函数 ==========

/**
 * 解码 PushFrame 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodePushFrame(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['PushFrame'], FIELD_INDEX);
}

/**
 * 解码 Response 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeResponse(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['Response'], FIELD_INDEX);
}

/**
 * 解码 Message 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['Message'], FIELD_INDEX);
}

/**
 * 解码 PushHeader 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodePushHeader(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['PushHeader'], FIELD_INDEX);
}

/**
 * 解码 ChatMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeChatMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['ChatMessage'], FIELD_INDEX);
}

/**
 * 解码 GiftMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeGiftMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['GiftMessage'], FIELD_INDEX);
}

/**
 * 解码 MemberMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeMemberMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['MemberMessage'], FIELD_INDEX);
}

/**
 * 解码 LikeMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeLikeMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['LikeMessage'], FIELD_INDEX);
}

/**
 * 解码 SocialMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeSocialMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['SocialMessage'], FIELD_INDEX);
}

/**
 * 解码 RoomStatsMessage 消息
 * @param {Uint8Array}   buf  - Protobuf 编码的二进制数据
 * @param {number}       start - 起始偏移 (默认 0)
 * @returns {object}
 */
function decodeRoomStatsMessage(buf, start) {
    start = start || 0;
    return decodeProto(buf, start || 0, buf.length, FIELD_INDEX['RoomStatsMessage'], FIELD_INDEX);
}


// ========== 导出 ==========

// 浏览器环境：挂载到 window（content script world: MAIN 需要）
if (typeof window !== 'undefined') {
    window.__douyinProto = {
        FIELD_INDEX, PROTO_SCHEMAS, decodeProto
        , decodePushFrame
        , decodeResponse
        , decodeMessage
        , decodePushHeader
        , decodeChatMessage
        , decodeGiftMessage
        , decodeMemberMessage
        , decodeLikeMessage
        , decodeSocialMessage
        , decodeRoomStatsMessage

    };
}

// Node.js 环境
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FIELD_INDEX, PROTO_SCHEMAS, decodeProto
        , decodePushFrame
        , decodeResponse
        , decodeMessage
        , decodePushHeader
        , decodeChatMessage
        , decodeGiftMessage
        , decodeMemberMessage
        , decodeLikeMessage
        , decodeSocialMessage
        , decodeRoomStatsMessage

    };
}
