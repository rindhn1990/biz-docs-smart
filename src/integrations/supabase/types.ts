export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          created_by: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          created_by: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      checklist_template_items: {
        Row: {
          date_key: string | null
          id: string
          kind: string
          label: string
          number_key: string | null
          sort_order: number
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date_key?: string | null
          id?: string
          kind: string
          label: string
          number_key?: string | null
          sort_order: number
          template_id: string
          updated_at?: string
        }
        Update: {
          date_key?: string | null
          id?: string
          kind?: string
          label?: string
          number_key?: string | null
          sort_order?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_templates: {
        Row: {
          col_labels: NonNullable<Json>
          id: string
          method: string
          name: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          col_labels?: NonNullable<Json>
          id?: string
          method: string
          name: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          col_labels?: NonNullable<Json>
          id?: string
          method?: string
          name?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      contractors: {
        Row: {
          address: string | null
          bank_account: string | null
          bank_name: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          representative: string | null
          representative_title: string | null
          source: string
          tax_code: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          representative?: string | null
          representative_title?: string | null
          source?: string
          tax_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          representative?: string | null
          representative_title?: string | null
          source?: string
          tax_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          acceptance_date: string | null
          advance_info: string | null
          assignee_id: string | null
          contract_number: string
          contractor_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string | null
          duration: string | null
          end_date: string | null
          guarantee_expiry: string | null
          guarantee_info: string | null
          id: string
          notes: string | null
          payment_terms: string | null
          project_id: string | null
          sign_date: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["contract_status"]
          tender_id: string | null
          title: string | null
          total_value: number
          updated_at: string
          updated_by: string | null
          value_before_vat: number | null
          vat_amount: number | null
          vat_rate: number | null
          warranty_expiry: string | null
          warranty_info: string | null
        }
        ComputedFields: never
        Insert: {
          acceptance_date?: string | null
          advance_info?: string | null
          assignee_id?: string | null
          contract_number: string
          contractor_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string | null
          duration?: string | null
          end_date?: string | null
          guarantee_expiry?: string | null
          guarantee_info?: string | null
          id?: string
          notes?: string | null
          payment_terms?: string | null
          project_id?: string | null
          sign_date?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          tender_id?: string | null
          title?: string | null
          total_value?: number
          updated_at?: string
          updated_by?: string | null
          value_before_vat?: number | null
          vat_amount?: number | null
          vat_rate?: number | null
          warranty_expiry?: string | null
          warranty_info?: string | null
        }
        Update: {
          acceptance_date?: string | null
          advance_info?: string | null
          assignee_id?: string | null
          contract_number?: string
          contractor_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string | null
          duration?: string | null
          end_date?: string | null
          guarantee_expiry?: string | null
          guarantee_info?: string | null
          id?: string
          notes?: string | null
          payment_terms?: string | null
          project_id?: string | null
          sign_date?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          tender_id?: string | null
          title?: string | null
          total_value?: number
          updated_at?: string
          updated_by?: string | null
          value_before_vat?: number | null
          vat_amount?: number | null
          vat_rate?: number | null
          warranty_expiry?: string | null
          warranty_info?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          bank_account: string | null
          bank_name: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          representative: string | null
          representative_title: string | null
          tax_code: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          representative?: string | null
          representative_title?: string | null
          tax_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          representative?: string | null
          representative_title?: string | null
          tax_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      document_extractions: {
        Row: {
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          document_id: string
          id: string
          model: string | null
          needs_review: boolean
          overall_confidence: number | null
          raw_json: NonNullable<Json>
          rejected_reason: string | null
          reviewed_json: Json | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          document_id: string
          id?: string
          model?: string | null
          needs_review?: boolean
          overall_confidence?: number | null
          raw_json?: NonNullable<Json>
          rejected_reason?: string | null
          reviewed_json?: Json | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          document_id?: string
          id?: string
          model?: string | null
          needs_review?: boolean
          overall_confidence?: number | null
          raw_json?: NonNullable<Json>
          rejected_reason?: string | null
          reviewed_json?: Json | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_extractions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_fields: {
        Row: {
          bbox_height: number | null
          bbox_left: number | null
          bbox_top: number | null
          bbox_width: number | null
          confidence: number
          created_at: string
          created_by: string | null
          document_id: string
          field_group: string | null
          field_key: string
          id: string
          label: string
          needs_review: boolean
          sort_order: number
          source_page: number | null
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          bbox_height?: number | null
          bbox_left?: number | null
          bbox_top?: number | null
          bbox_width?: number | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          document_id: string
          field_group?: string | null
          field_key: string
          id?: string
          label: string
          needs_review?: boolean
          sort_order?: number
          source_page?: number | null
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          bbox_height?: number | null
          bbox_left?: number | null
          bbox_top?: number | null
          bbox_width?: number | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          document_id?: string
          field_group?: string | null
          field_key?: string
          id?: string
          label?: string
          needs_review?: boolean
          sort_order?: number
          source_page?: number | null
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_fields_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_types: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          contract_id: string | null
          created_at: string
          created_by: string | null
          doc_type: string | null
          doc_type_code: string | null
          doc_type_confidence: number | null
          file_name: string
          file_size: number | null
          folder: string
          id: string
          mime_type: string | null
          notes: string | null
          ocr_error: string | null
          ocr_provider: string | null
          ocr_text: string | null
          page_count: number | null
          payment_id: string | null
          project_id: string | null
          replaces_id: string | null
          status: Database["public"]["Enums"]["doc_status"]
          storage_path: string
          tender_id: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          doc_type?: string | null
          doc_type_code?: string | null
          doc_type_confidence?: number | null
          file_name: string
          file_size?: number | null
          folder?: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          ocr_error?: string | null
          ocr_provider?: string | null
          ocr_text?: string | null
          page_count?: number | null
          payment_id?: string | null
          project_id?: string | null
          replaces_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          storage_path: string
          tender_id?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          doc_type?: string | null
          doc_type_code?: string | null
          doc_type_confidence?: number | null
          file_name?: string
          file_size?: number | null
          folder?: string
          id?: string
          mime_type?: string | null
          notes?: string | null
          ocr_error?: string | null
          ocr_provider?: string | null
          ocr_text?: string | null
          page_count?: number | null
          payment_id?: string | null
          project_id?: string | null
          replaces_id?: string | null
          status?: Database["public"]["Enums"]["doc_status"]
          storage_path?: string
          tender_id?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_replaces_id_fkey"
            columns: ["replaces_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_contracts: {
        Row: {
          base_salary: number | null
          contract_number: string
          contract_type: string | null
          created_at: string
          created_by: string | null
          employee_id: string | null
          end_date: string | null
          id: string
          notes: string | null
          position: string | null
          start_date: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          base_salary?: number | null
          contract_number: string
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          position?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          base_salary?: number | null
          contract_number?: string
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          position?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_contracts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_summary_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_contracts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_document_fields: {
        Row: {
          bbox_height: number | null
          bbox_left: number | null
          bbox_top: number | null
          bbox_width: number | null
          confidence: number
          created_at: string
          created_by: string | null
          document_id: string
          field_key: string
          id: string
          label: string
          needs_review: boolean
          sort_order: number
          source_page: number | null
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          bbox_height?: number | null
          bbox_left?: number | null
          bbox_top?: number | null
          bbox_width?: number | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          document_id: string
          field_key: string
          id?: string
          label: string
          needs_review?: boolean
          sort_order?: number
          source_page?: number | null
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          bbox_height?: number | null
          bbox_left?: number | null
          bbox_top?: number | null
          bbox_width?: number | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          document_id?: string
          field_key?: string
          id?: string
          label?: string
          needs_review?: boolean
          sort_order?: number
          source_page?: number | null
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_document_fields_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_document_fields_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_summary_view"
            referencedColumns: ["latest_document_id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string
          created_by: string | null
          doc_type: string
          employee_id: string | null
          file_name: string
          file_size: number | null
          id: string
          mime_type: string | null
          notes: string | null
          page_count: number | null
          status: Database["public"]["Enums"]["doc_status"]
          storage_path: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          doc_type: string
          employee_id?: string | null
          file_name: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          page_count?: number | null
          status?: Database["public"]["Enums"]["doc_status"]
          storage_path?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          doc_type?: string
          employee_id?: string | null
          file_name?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          page_count?: number | null
          status?: Database["public"]["Enums"]["doc_status"]
          storage_path?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_summary_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          degree_issue_date: string | null
          degree_major: string | null
          degree_name: string | null
          degree_school: string | null
          department: string | null
          email: string | null
          full_name: string
          hometown: string | null
          id: string
          id_issue_date: string | null
          id_issue_place: string | null
          id_number: string | null
          position: string | null
          unit_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          degree_issue_date?: string | null
          degree_major?: string | null
          degree_name?: string | null
          degree_school?: string | null
          department?: string | null
          email?: string | null
          full_name: string
          hometown?: string | null
          id?: string
          id_issue_date?: string | null
          id_issue_place?: string | null
          id_number?: string | null
          position?: string | null
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          degree_issue_date?: string | null
          degree_major?: string | null
          degree_name?: string | null
          degree_school?: string | null
          department?: string | null
          email?: string | null
          full_name?: string
          hometown?: string | null
          id?: string
          id_issue_date?: string | null
          id_issue_place?: string | null
          id_number?: string | null
          position?: string | null
          unit_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "hr_unit_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "hr_units"
            referencedColumns: ["id"]
          },
        ]
      }
      export_history: {
        Row: {
          contract_id: string | null
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          document_id: string | null
          exported_by: string | null
          exported_by_email: string | null
          file_name: string
          id: string
          module: string
          payment_id: string | null
          template_id: string | null
          template_name: string | null
          tender_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          document_id?: string | null
          exported_by?: string | null
          exported_by_email?: string | null
          file_name: string
          id?: string
          module?: string
          payment_id?: string | null
          template_id?: string | null
          template_name?: string | null
          tender_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          document_id?: string | null
          exported_by?: string | null
          exported_by_email?: string | null
          file_name?: string
          id?: string
          module?: string
          payment_id?: string | null
          template_id?: string | null
          template_name?: string | null
          tender_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "export_history_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_history_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_history_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_history_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_history_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_email_templates: {
        Row: {
          body: string
          id: string
          name: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          name: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          id?: string
          name?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      hr_file_cleanup: {
        Row: {
          created_at: string
          id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          storage_path?: string
        }
        Relationships: []
      }
      hr_salaries: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          note: string | null
          period: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          note?: string | null
          period: string
          source?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          note?: string | null
          period?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_salaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_summary_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_salaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_salary_mail_log: {
        Row: {
          amount: number | null
          created_at: string
          email: string | null
          employee_id: string | null
          employee_name: string | null
          error: string | null
          id: string
          kind: string
          period: string | null
          provider_id: string | null
          sent_by: string | null
          status: string
          subject: string | null
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          email?: string | null
          employee_id?: string | null
          employee_name?: string | null
          error?: string | null
          id?: string
          kind?: string
          period?: string | null
          provider_id?: string | null
          sent_by?: string | null
          status: string
          subject?: string | null
          template_id?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          email?: string | null
          employee_id?: string | null
          employee_name?: string | null
          error?: string | null
          id?: string
          kind?: string
          period?: string | null
          provider_id?: string | null
          sent_by?: string | null
          status?: string
          subject?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_salary_mail_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_summary_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_salary_mail_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_units: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          level: string
          read_at: string | null
          title: string
          updated_at: string
          updated_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          level?: string
          read_at?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          level?: string
          read_at?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      password_reset_requests: {
        Row: {
          counted: boolean
          created_at: string
          id: string
          ip_hash: string
          normalized_email: string
        }
        ComputedFields: never
        Insert: {
          counted?: boolean
          created_at?: string
          id?: string
          ip_hash: string
          normalized_email: string
        }
        Update: {
          counted?: boolean
          created_at?: string
          id?: string
          ip_hash?: string
          normalized_email?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          assignee_id: string | null
          contract_id: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          installment_no: number
          notes: string | null
          override_reason: string | null
          paid_date: string | null
          request_date: string | null
          status: Database["public"]["Enums"]["payment_status"]
          total_amount: number
          updated_at: string
          updated_by: string | null
          vat_amount: number | null
          vat_rate: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          assignee_id?: string | null
          contract_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          installment_no?: number
          notes?: string | null
          override_reason?: string | null
          paid_date?: string | null
          request_date?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          total_amount?: number
          updated_at?: string
          updated_by?: string | null
          vat_amount?: number | null
          vat_rate?: number | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          assignee_id?: string | null
          contract_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          installment_no?: number
          notes?: string | null
          override_reason?: string | null
          paid_date?: string | null
          request_date?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          total_amount?: number
          updated_at?: string
          updated_by?: string | null
          vat_amount?: number | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          can_access_hr: boolean
          can_access_tender: boolean
          created_at: string
          department: string | null
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          must_change_password: boolean
          phone: string | null
          position: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          can_access_hr?: boolean
          can_access_tender?: boolean
          created_at?: string
          department?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          position?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          can_access_hr?: boolean
          can_access_tender?: boolean
          created_at?: string
          department?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          position?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          code: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          description: string | null
          funding_source: string | null
          id: string
          location: string | null
          name: string
          owner_id: string | null
          project_type: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          description?: string | null
          funding_source?: string | null
          id?: string
          location?: string | null
          name: string
          owner_id?: string | null
          project_type?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          description?: string | null
          funding_source?: string | null
          id?: string
          location?: string | null
          name?: string
          owner_id?: string | null
          project_type?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      template_fields: {
        Row: {
          created_at: string
          created_by: string | null
          default_value: string | null
          format: string | null
          id: string
          label: string | null
          placeholder: string
          source_entity: string | null
          source_field: string | null
          template_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          default_value?: string | null
          format?: string | null
          id?: string
          label?: string | null
          placeholder: string
          source_entity?: string | null
          source_field?: string | null
          template_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_value?: string | null
          format?: string | null
          id?: string
          label?: string | null
          placeholder?: string
          source_entity?: string | null
          source_field?: string | null
          template_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template_fields_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      template_mappings: {
        Row: {
          created_at: string
          created_by: string | null
          date_format: string | null
          id: string
          label: string
          placeholder: string
          sort_order: number
          source_field: string | null
          template_id: string
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          date_format?: string | null
          id?: string
          label: string
          placeholder: string
          sort_order?: number
          source_field?: string | null
          template_id: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date_format?: string | null
          id?: string
          label?: string
          placeholder?: string
          sort_order?: number
          source_field?: string | null
          template_id?: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template_mappings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          body: string | null
          category: string | null
          created_at: string
          created_by: string | null
          delimiter_style: string
          description: string | null
          file_name: string | null
          id: string
          is_default: boolean
          method: string | null
          mime_type: string | null
          module: string
          name: string
          parent_id: string | null
          sort_order: number
          source_docx_path: string | null
          storage_path: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          delimiter_style?: string
          description?: string | null
          file_name?: string | null
          id?: string
          is_default?: boolean
          method?: string | null
          mime_type?: string | null
          module?: string
          name: string
          parent_id?: string | null
          sort_order?: number
          source_docx_path?: string | null
          storage_path?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          body?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          delimiter_style?: string
          description?: string | null
          file_name?: string | null
          id?: string
          is_default?: boolean
          method?: string | null
          mime_type?: string | null
          module?: string
          name?: string
          parent_id?: string | null
          sort_order?: number
          source_docx_path?: string | null
          storage_path?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "templates_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_center_field_group: {
        Row: {
          created_at: string
          id: string
          method: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          method: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          method?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      tender_center_field_order: {
        Row: {
          field_key: string
          group_id: string | null
          method: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          field_key: string
          group_id?: string | null
          method: string
          sort_order: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          field_key?: string
          group_id?: string | null
          method?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_center_field_order_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "tender_center_field_group"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_checklist_items: {
        Row: {
          auto_date: boolean
          auto_number: boolean
          checklist_id: string
          date_key: string | null
          doc_date: string | null
          doc_number: string
          id: string
          kind: string
          label: string
          note: string
          number_key: string | null
          sort_order: number
          template_item_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_date?: boolean
          auto_number?: boolean
          checklist_id: string
          date_key?: string | null
          doc_date?: string | null
          doc_number?: string
          id?: string
          kind: string
          label: string
          note?: string
          number_key?: string | null
          sort_order: number
          template_item_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_date?: boolean
          auto_number?: boolean
          checklist_id?: string
          date_key?: string | null
          doc_date?: string | null
          doc_number?: string
          id?: string
          kind?: string
          label?: string
          note?: string
          number_key?: string | null
          sort_order?: number
          template_item_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "tender_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tender_checklist_items_template_item_id_fkey"
            columns: ["template_item_id"]
            isOneToOne: false
            referencedRelation: "checklist_template_items"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_checklists: {
        Row: {
          col_labels: Json | null
          created_at: string
          created_by: string | null
          id: string
          method: string
          template_id: string
          tender_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          col_labels?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          method: string
          template_id: string
          tender_id: string
          title: string
          updated_at?: string
        }
        Update: {
          col_labels?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          template_id?: string
          tender_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tender_checklists_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tender_checklists_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: true
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_contractors: {
        Row: {
          bid_received_date: string | null
          contractor_id: string
          created_at: string
          created_by: string | null
          id: string
          is_nonwinning: boolean
          nonwinning_reason: string | null
          notes: string | null
          price: number | null
          role: string
          sort_order: number
          tender_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bid_received_date?: string | null
          contractor_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_nonwinning?: boolean
          nonwinning_reason?: string | null
          notes?: string | null
          price?: number | null
          role?: string
          sort_order?: number
          tender_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bid_received_date?: string | null
          contractor_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_nonwinning?: boolean
          nonwinning_reason?: string | null
          notes?: string | null
          price?: number | null
          role?: string
          sort_order?: number
          tender_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_contractors_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tender_contractors_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_data: {
        Row: {
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          id: string
          tender_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          tender_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          tender_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_data_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: true
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_method_field_order: {
        Row: {
          field_keys: string[]
          method: string
        }
        ComputedFields: never
        Insert: {
          field_keys?: string[]
          method: string
        }
        Update: {
          field_keys?: string[]
          method?: string
        }
        Relationships: []
      }
      tender_signers: {
        Row: {
          authorization_date: string
          authorization_number: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          authorization_date?: string
          authorization_number?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          authorization_date?: string
          authorization_number?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      tender_sources: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          file_name: string
          file_size: number | null
          id: string
          mime_type: string | null
          parsed: NonNullable<Json>
          status: string
          storage_path: string | null
          tender_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          file_name: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          parsed?: NonNullable<Json>
          status?: string
          storage_path?: string | null
          tender_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          file_name?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          parsed?: NonNullable<Json>
          status?: string
          storage_path?: string | null
          tender_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_sources_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_steps: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          doc_type: string | null
          id: string
          name: string
          required: boolean
          sort_order: number
          status: string
          template_id: string | null
          tender_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          doc_type?: string | null
          id?: string
          name: string
          required?: boolean
          sort_order?: number
          status?: string
          template_id?: string | null
          tender_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          doc_type?: string | null
          id?: string
          name?: string
          required?: boolean
          sort_order?: number
          status?: string
          template_id?: string | null
          tender_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tender_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tender_steps_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_template_order: {
        Row: {
          sort_order: number
          template_id: string
          tender_id: string
        }
        ComputedFields: never
        Insert: {
          sort_order?: number
          template_id: string
          tender_id: string
        }
        Update: {
          sort_order?: number
          template_id?: string
          tender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tender_template_order_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tender_template_order_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tenders: {
        Row: {
          assignee_id: string | null
          bid_value: number | null
          code: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          duration: string | null
          funding_source: string | null
          id: string
          invited_by: string | null
          issue_date: string | null
          location: string | null
          method: string | null
          name: string
          notes: string | null
          open_date: string | null
          package_value: number | null
          project_id: string | null
          result_date: string | null
          status: Database["public"]["Enums"]["tender_status"]
          submit_deadline: string | null
          tender_type: string | null
          updated_at: string
          updated_by: string | null
          won_value: number | null
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          bid_value?: number | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          duration?: string | null
          funding_source?: string | null
          id?: string
          invited_by?: string | null
          issue_date?: string | null
          location?: string | null
          method?: string | null
          name: string
          notes?: string | null
          open_date?: string | null
          package_value?: number | null
          project_id?: string | null
          result_date?: string | null
          status?: Database["public"]["Enums"]["tender_status"]
          submit_deadline?: string | null
          tender_type?: string | null
          updated_at?: string
          updated_by?: string | null
          won_value?: number | null
        }
        Update: {
          assignee_id?: string | null
          bid_value?: number | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          duration?: string | null
          funding_source?: string | null
          id?: string
          invited_by?: string | null
          issue_date?: string | null
          location?: string | null
          method?: string | null
          name?: string
          notes?: string | null
          open_date?: string | null
          package_value?: number | null
          project_id?: string | null
          result_date?: string | null
          status?: Database["public"]["Enums"]["tender_status"]
          submit_deadline?: string | null
          tender_type?: string | null
          updated_at?: string
          updated_by?: string | null
          won_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tenders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workflow_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          from_status: string | null
          id: string
          note: string | null
          to_status: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      workflow_steps: {
        Row: {
          created_at: string
          created_by: string | null
          doc_type: string | null
          id: string
          method: string
          name: string
          required: boolean
          sort_order: number
          template_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          doc_type?: string | null
          id?: string
          method: string
          name: string
          required?: boolean
          sort_order?: number
          template_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          doc_type?: string | null
          id?: string
          method?: string
          name?: string
          required?: boolean
          sort_order?: number
          template_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      employee_summary_view: {
        Row: {
          address: string | null
          base_salary: number | null
          contract_id: string | null
          contract_number: string | null
          contract_status: string | null
          contract_type: string | null
          created_at: string | null
          date_of_birth: string | null
          degree_major: string | null
          degree_name: string | null
          degree_school: string | null
          department: string | null
          email: string | null
          end_date: string | null
          full_name: string | null
          hometown: string | null
          id: string | null
          id_issue_date: string | null
          id_issue_place: string | null
          id_number: string | null
          latest_document_id: string | null
          position: string | null
          start_date: string | null
          unit_id: string | null
          unit_name: string | null
          unit_sort_order: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "employees_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "hr_unit_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "hr_units"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_unit_counts: {
        Row: {
          employee_count: number | null
          id: string | null
          name: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      cleanup_tender_fields: { Args: { _rows: Json }; Returns: string[] }
      complete_password_change: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      copy_checklist_template: {
        Args: { _method: string; _source_id: string }
        Returns: string
      }
      create_tender_checklist: { Args: { _tender_id: string }; Returns: string }
      delete_hr_entity: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      reorder_checklist_template_items: {
        Args: { _item_ids: string[]; _template_id: string }
        Returns: undefined
      }
      reorder_hr_units: { Args: { _ids: string[] }; Returns: undefined }
      reorder_tender_checklist: {
        Args: { _checklist_id: string; _item_ids: string[] }
        Returns: undefined
      }
      reset_document_fields: { Args: { _document_id: string }; Returns: number }
      update_template_region_group: {
        Args: { _changes: Json }
        Returns: number
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "manager"
        | "commercial"
        | "contract"
        | "payment"
        | "viewer"
      contract_status:
        | "not_started"
        | "in_progress"
        | "expiring"
        | "expired"
        | "completed"
        | "liquidated"
      doc_status:
        | "new"
        | "ocr_done"
        | "extracted"
        | "pending_review"
        | "approved"
        | "rejected"
        | "archived"
      payment_status: "draft" | "pending" | "approved" | "rejected" | "paid"
      tender_status:
        | "preparing"
        | "submitted"
        | "evaluating"
        | "won"
        | "lost"
        | "cancelled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "manager",
        "commercial",
        "contract",
        "payment",
        "viewer",
      ],
      contract_status: [
        "not_started",
        "in_progress",
        "expiring",
        "expired",
        "completed",
        "liquidated",
      ],
      doc_status: [
        "new",
        "ocr_done",
        "extracted",
        "pending_review",
        "approved",
        "rejected",
        "archived",
      ],
      payment_status: ["draft", "pending", "approved", "rejected", "paid"],
      tender_status: [
        "preparing",
        "submitted",
        "evaluating",
        "won",
        "lost",
        "cancelled",
      ],
    },
  },
} as const
