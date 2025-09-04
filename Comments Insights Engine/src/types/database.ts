/**
 * Database Schema Types for Smart Comment Management System
 * 
 * Generated from Devv table definitions with proper TypeScript interfaces
 * for type-safe database operations and component props.
 */

// Base system fields present in all tables
export interface BaseRecord {
  _uid: string;  // User ID (system)
  _id: string;   // Unique record ID (system)
  _tid: string;  // Table ID (system)
}

// Comment sentiment analysis results
export type CommentSentiment = 'positive' | 'neutral' | 'negative';
export type CommentIntent = 'question' | 'complaint' | 'compliment' | 'request' | 'feedback';
export type CommentPriority = 'high' | 'medium' | 'low';
export type CommentStatus = 'pending' | 'analyzed' | 'replied' | 'archived';

// Social media platforms
export type SocialPlatform = 'facebook' | 'instagram' | 'twitter' | 'youtube' | 'linkedin' | 'tiktok' | 'other';

// Reply generation options
export type ReplyTone = 'professional' | 'friendly' | 'humorous';
export type ReplyStatus = 'draft' | 'reviewed' | 'sent' | 'scheduled';

// Template categorization
export type TemplateCategory = 'complaint_response' | 'thank_you' | 'question_answer' | 'general_inquiry' | 'apology' | 'follow_up';

// Preset types for common scenarios
export type PresetType = 'faq' | 'complaint_resolution' | 'product_inquiry' | 'support_request' | 'general_response';
export type IndustryCategory = 'ecommerce' | 'saas' | 'restaurant' | 'healthcare' | 'education' | 'general';

/**
 * Comments Table Schema
 * Stores imported social media comments with AI analysis results
 */
export interface Comment extends BaseRecord {
  content: string;
  platform: SocialPlatform;
  author_name: string;
  author_handle: string;
  sentiment: CommentSentiment;
  intent: CommentIntent;
  key_demands: string; // JSON array of extracted demands
  priority: CommentPriority;
  status: CommentStatus;
  batch_id: string;
  imported_at: string; // ISO 8601 timestamp
  analyzed_at: string; // ISO 8601 timestamp
}

/**
 * Parsed key demands from comment analysis
 */
export interface KeyDemand {
  topic: string;
  urgency: 'high' | 'medium' | 'low';
  category: string;
  sentiment: CommentSentiment;
}

/**
 * Replies Table Schema
 * Stores AI-generated replies with customization tracking
 */
export interface Reply extends BaseRecord {
  comment_id: string; // Reference to Comment._id
  content: string;
  tone: ReplyTone;
  template_id: string | null; // Reference to Template._id or null
  status: ReplyStatus;
  is_customized: 'true' | 'false'; // Boolean as string
  generation_prompt: string;
  created_at: string; // ISO 8601 timestamp
  sent_at: string | null; // ISO 8601 timestamp or null
  engagement_metrics: string; // JSON string of metrics
}

/**
 * Engagement metrics for reply performance tracking
 */
export interface EngagementMetrics {
  likes?: number;
  responses?: number;
  shares?: number;
  reaction_type?: string[];
  engagement_rate?: number;
}

/**
 * Templates Table Schema
 * Reply template library with usage tracking
 */
export interface Template extends BaseRecord {
  title: string;
  content: string; // Template with placeholders like {name}
  category: TemplateCategory;
  tone: ReplyTone;
  tags: string; // Comma-separated tags
  placeholders: string; // JSON array of placeholder variables
  usage_count: number;
  is_active: 'true' | 'false'; // Boolean as string
  created_at: string; // ISO 8601 timestamp
  last_used_at: string; // ISO 8601 timestamp
}

/**
 * Template placeholder variable definition
 */
export interface TemplatePlaceholder {
  name: string; // Variable name like "name", "product"
  description: string; // What this placeholder represents
  required: boolean; // Whether this placeholder must be filled
  default_value?: string; // Optional default value
}

/**
 * Presets Table Schema
 * Common question presets and response scenarios
 */
export interface Preset extends BaseRecord {
  title: string;
  description: string;
  type: PresetType;
  trigger_keywords: string; // JSON array of trigger keywords
  sample_questions: string; // JSON array of example questions
  recommended_response: string;
  intent_match: CommentIntent;
  industry: IndustryCategory;
  priority_level: number; // 1=highest, 5=lowest
  frequency_score: number; // Higher = more common
  is_active: 'true' | 'false'; // Boolean as string
  created_at: string; // ISO 8601 timestamp
  last_updated_at: string; // ISO 8601 timestamp
}

/**
 * Data Transfer Objects for API operations
 */

// Comment import from CSV or bulk paste
export interface CommentImportData {
  content: string;
  platform: SocialPlatform;
  author_name: string;
  author_handle: string;
  batch_id?: string; // Optional during import
}

// Reply generation request
export interface ReplyGenerationRequest {
  comment_id: string;
  tone: ReplyTone;
  template_id?: string;
  custom_prompt?: string;
}

// Template creation/update
export interface TemplateCreateData {
  title: string;
  content: string;
  category: TemplateCategory;
  tone: ReplyTone;
  tags: string[];
  placeholders: TemplatePlaceholder[];
}

// Preset creation/update
export interface PresetCreateData {
  title: string;
  description: string;
  type: PresetType;
  trigger_keywords: string[];
  sample_questions: string[];
  recommended_response: string;
  intent_match: CommentIntent;
  industry: IndustryCategory;
  priority_level: number;
  frequency_score: number;
}

/**
 * Query result types for table operations
 */
export interface CommentsQueryResult {
  comments: Comment[];
  total: number;
  hasMore: boolean;
}

export interface RepliesQueryResult {
  replies: Reply[];
  total: number;
  hasMore: boolean;
}

export interface TemplatesQueryResult {
  templates: Template[];
  total: number;
  hasMore: boolean;
}

export interface PresetsQueryResult {
  presets: Preset[];
  total: number;
  hasMore: boolean;
}