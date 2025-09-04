/**
 * Comment Parser Utilities
 * 
 * Handles parsing of bulk pasted comments and CSV imports with intelligent
 * format detection and data extraction.
 */

import { CommentImportData, SocialPlatform } from '@/types/database';

export interface ParseResult {
  success: CommentImportData[];
  errors: ParseError[];
  totalProcessed: number;
}

export interface ParseError {
  line: number;
  content: string;
  error: string;
}

/**
 * Parse bulk pasted comments - supports multiple formats
 */
export function parseBulkComments(text: string): ParseResult {
  const lines = text.split('\n').filter(line => line.trim());
  const results: ParseResult = {
    success: [],
    errors: [],
    totalProcessed: lines.length
  };

  lines.forEach((line, index) => {
    try {
      const parsed = parseCommentLine(line, index + 1);
      if (parsed) {
        results.success.push(parsed);
      }
    } catch (error) {
      results.errors.push({
        line: index + 1,
        content: line,
        error: error instanceof Error ? error.message : 'Unknown parsing error'
      });
    }
  });

  return results;
}

/**
 * Parse CSV content with intelligent column detection
 */
export function parseCSVComments(csvContent: string): ParseResult {
  const lines = csvContent.split('\n').filter(line => line.trim());
  const results: ParseResult = {
    success: [],
    errors: [],
    totalProcessed: Math.max(0, lines.length - 1) // Exclude header
  };

  if (lines.length === 0) {
    return results;
  }

  // Detect CSV format and headers
  const headers = parseCSVLine(lines[0]);
  const columnMap = detectColumnMapping(headers);

  // Process data rows
  lines.slice(1).forEach((line, index) => {
    try {
      const values = parseCSVLine(line);
      const parsed = parseCSVRow(values, columnMap, index + 2); // +2 for header and 0-based index
      if (parsed) {
        results.success.push(parsed);
      }
    } catch (error) {
      results.errors.push({
        line: index + 2, // +2 for header and 0-based index
        content: line,
        error: error instanceof Error ? error.message : 'Unknown parsing error'
      });
    }
  });

  return results;
}

/**
 * Parse a single comment line with format detection
 */
function parseCommentLine(line: string, lineNumber: number): CommentImportData | null {
  const trimmed = line.trim();
  
  if (!trimmed) {
    return null; // Skip empty lines
  }

  // Format 1: Just comment text
  if (!trimmed.includes('|') && !trimmed.includes(',')) {
    const author = extractAuthor(trimmed);
    return {
      content: trimmed,
      author_name: author?.name || 'Anonymous',
      author_handle: author?.handle || '',
      platform: 'other',
      batch_id: '' // Will be set during import
    };
  }

  // Format 2: Pipe-separated (Author | Comment | Platform)
  if (trimmed.includes('|')) {
    const parts = trimmed.split('|').map(p => p.trim());
    const authorInfo = parseAuthorInfo(parts[0] || 'Anonymous');
    return {
      content: parts[1] || parts[0],
      author_name: authorInfo.name,
      author_handle: authorInfo.handle,
      platform: normalizePlatform(parts[2] || 'other'),
      batch_id: '' // Will be set during import
    };
  }

  // Format 3: Comma-separated (basic CSV)
  const parts = parseCSVLine(trimmed);
  if (parts.length >= 2) {
    const authorInfo = parseAuthorInfo(parts[0] || 'Anonymous');
    return {
      content: parts[1],
      author_name: authorInfo.name,
      author_handle: authorInfo.handle,
      platform: normalizePlatform(parts[2] || 'other'),
      batch_id: '' // Will be set during import
    };
  }

  // Fallback: treat entire line as comment
  const author = extractAuthor(trimmed);
  return {
    content: trimmed,
    author_name: author?.name || 'Anonymous',
    author_handle: author?.handle || '',
    platform: 'other',
    batch_id: '' // Will be set during import
  };
}

/**
 * Parse CSV line handling quotes and commas
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];
    
    if (char === '"' && (i === 0 || line[i - 1] === ',')) {
      inQuotes = true;
    } else if (char === '"' && inQuotes && (i === line.length - 1 || line[i + 1] === ',')) {
      inQuotes = false;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
    i++;
  }
  
  result.push(current.trim());
  return result.map(field => field.replace(/^"|"$/g, '')); // Remove surrounding quotes
}

/**
 * Detect CSV column mapping
 */
function detectColumnMapping(headers: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  
  headers.forEach((header, index) => {
    const normalized = header.toLowerCase().trim();
    
    // Comment content detection
    if (normalized.includes('comment') || normalized.includes('message') || 
        normalized.includes('text') || normalized.includes('content')) {
      mapping.content = index;
    }
    
    // Author detection
    else if (normalized.includes('author') || normalized.includes('user') || 
             normalized.includes('name') || normalized.includes('from')) {
      mapping.author = index;
    }
    
    // Platform detection
    else if (normalized.includes('platform') || normalized.includes('source') || 
             normalized.includes('site') || normalized.includes('channel')) {
      mapping.platform = index;
    }
    
    // URL detection
    else if (normalized.includes('url') || normalized.includes('link') || 
             normalized.includes('post')) {
      mapping.url = index;
    }
    
    // Date detection
    else if (normalized.includes('date') || normalized.includes('time') || 
             normalized.includes('created')) {
      mapping.date = index;
    }
  });

  return mapping;
}

/**
 * Parse CSV row using column mapping
 */
function parseCSVRow(values: string[], columnMap: Record<string, number>, lineNumber: number): CommentImportData | null {
  const content = values[columnMap.content || 0]?.trim();
  
  if (!content) {
    throw new Error('Missing comment content');
  }

  const authorInfo = parseAuthorInfo(values[columnMap.author || 1]?.trim() || 'Anonymous');
  
  return {
    content,
    author_name: authorInfo.name,
    author_handle: authorInfo.handle,
    platform: normalizePlatform(values[columnMap.platform || 2]?.trim() || 'other'),
    batch_id: '' // Will be set during import
  };
}

/**
 * Extract potential author from comment text
 */
function extractAuthor(text: string): { name: string; handle: string } | null {
  // Look for patterns like "@username" or "- John Smith"
  const atMatch = text.match(/@([a-zA-Z0-9_]+)/);
  if (atMatch) {
    return { name: atMatch[1], handle: atMatch[1] };
  }
  
  const dashMatch = text.match(/^-\s*([a-zA-Z\s]+)/);
  if (dashMatch) {
    return { name: dashMatch[1].trim(), handle: '' };
  }
  
  return null;
}

/**
 * Parse author information into name and handle
 */
function parseAuthorInfo(authorString: string): { name: string; handle: string } {
  if (!authorString || authorString.trim() === '') {
    return { name: 'Anonymous', handle: '' };
  }

  // Check if it's a handle (starts with @)
  if (authorString.startsWith('@')) {
    const handle = authorString.slice(1);
    return { name: handle, handle };
  }

  // Check if it contains both name and handle: "John Smith (@johnsmith)"
  const match = authorString.match(/^(.+?)\s*\(@([^)]+)\)$/);
  if (match) {
    return { name: match[1].trim(), handle: match[2] };
  }

  // Check if it contains handle at end: "John Smith @johnsmith"
  const handleMatch = authorString.match(/^(.+?)\s+@([a-zA-Z0-9_]+)$/);
  if (handleMatch) {
    return { name: handleMatch[1].trim(), handle: handleMatch[2] };
  }

  // Default: treat as name only
  return { name: authorString.trim(), handle: '' };
}

/**
 * Normalize platform names to valid enum values
 */
function normalizePlatform(platform: string): SocialPlatform {
  const normalized = platform.toLowerCase().trim();
  
  switch (normalized) {
    case 'facebook':
    case 'fb':
      return 'facebook';
    case 'instagram':
    case 'ig':
      return 'instagram';
    case 'twitter':
    case 'x':
      return 'twitter';
    case 'youtube':
    case 'yt':
      return 'youtube';
    case 'linkedin':
    case 'li':
      return 'linkedin';
    case 'tiktok':
    case 'tt':
      return 'tiktok';
    default:
      return 'other';
  }
}

/**
 * Validate comment data
 */
export function validateCommentData(data: CommentImportData): string[] {
  const errors: string[] = [];
  
  if (!data.content?.trim()) {
    errors.push('Comment content is required');
  }
  
  if (data.content && data.content.length > 5000) {
    errors.push('Comment content too long (max 5000 characters)');
  }
  
  if (data.author_name && data.author_name.length > 100) {
    errors.push('Author name too long (max 100 characters)');
  }
  
  return errors;
}

/**
 * Generate preview of parsed data
 */
export function generateParsePreview(result: ParseResult, maxItems = 5): {
  preview: CommentImportData[];
  summary: {
    total: number;
    successful: number;
    errors: number;
    platforms: string[];
    authors: string[];
  };
} {
  const preview = result.success.slice(0, maxItems);
  const platforms = [...new Set(result.success.map(c => c.platform))];
  const authors = [...new Set(result.success.map(c => c.author_name))].slice(0, 10);
  
  return {
    preview,
    summary: {
      total: result.totalProcessed,
      successful: result.success.length,
      errors: result.errors.length,
      platforms,
      authors
    }
  };
}