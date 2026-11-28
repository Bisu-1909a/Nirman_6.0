export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      Hospitals: {
        Row: {
          hospital_id: string
          hospital_name: string
          address: string
          latitude: number
          longitude: number
          contact_number: string
          emergency_capabilities: string[]
          availability_status: string
          last_updated: string
        }
      }
      Emergency_Requests: {
        Row: {
          request_id: string
          emergency_category: string
          user_location: Json
          selected_hospital_id: string
          request_status: string
          created_at: string
          accepted_at: string | null
          arrived_at: string | null
          closed_at: string | null
        }
      }
      Preparation_Tasks: {
        Row: {
          task_id: string
          request_id: string
          task_description: string
          assigned_role: string
          task_status: string
          claimed_at: string | null
          completed_at: string | null
        }
      }
      Request_Audit_Log: {
        Row: {
          log_id: string
          request_id: string
          action: string
          actor_id: string
          timestamp: string
          additional_details: string | null
        }
      }
    }
  }
}
