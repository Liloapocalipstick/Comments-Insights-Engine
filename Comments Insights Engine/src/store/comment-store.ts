/**
 * Comment Store
 * 
 * Zustand store for managing imported comments, processing state,
 * and batch operations. Handles local state until database is ready.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Comment, CommentImportData } from '@/types/database';

export interface CommentStats {
  total: number;
  byStatus: Record<Comment['status'], number>;
  bySentiment: Record<Comment['sentiment'], number>;
  byPriority: Record<Comment['priority'], number>;
  imported: number;
  processed: number;
  errors: number;
}

export interface CommentStoreState {
  // Comments data
  comments: Comment[];
  importErrors: Array<{ data: CommentImportData; error: string }>;
  
  // Processing state
  isImporting: boolean;
  importProgress: number;
  lastImportId: string | null;
  
  // Statistics
  stats: CommentStats;
  
  // Actions
  addComments: (comments: Comment[]) => void;
  addImportErrors: (errors: Array<{ data: CommentImportData; error: string }>) => void;
  updateComment: (id: string, updates: Partial<Comment>) => void;
  deleteComment: (id: string) => void;
  clearComments: () => void;
  setImportingState: (isImporting: boolean, progress?: number) => void;
  setLastImportId: (id: string) => void;
  refreshStats: () => void;
  
  // Getters
  getCommentsByStatus: (status: Comment['status']) => Comment[];
  getCommentsBySentiment: (sentiment: Comment['sentiment']) => Comment[];
  getCommentsByBatch: (batchId: string) => Comment[];
  searchComments: (query: string) => Comment[];
}

const initialStats: CommentStats = {
  total: 0,
  byStatus: {
    pending: 0,
    analyzed: 0,
    replied: 0,
    archived: 0
  },
  bySentiment: {
    positive: 0,
    negative: 0,
    neutral: 0
  },
  byPriority: {
    low: 0,
    medium: 0,
    high: 0
  },
  imported: 0,
  processed: 0,
  errors: 0
};

export const useCommentStore = create<CommentStoreState>()(
  persist(
    (set, get) => ({
      // Initial state
      comments: [],
      importErrors: [],
      isImporting: false,
      importProgress: 0,
      lastImportId: null,
      stats: initialStats,

      // Actions
      addComments: (newComments) => {
        set((state) => {
          const updatedComments = [...state.comments, ...newComments];
          const updatedStats = calculateStats(updatedComments, state.importErrors);
          
          return {
            comments: updatedComments,
            stats: updatedStats
          };
        });
      },

      addImportErrors: (errors) => {
        set((state) => {
          const updatedErrors = [...state.importErrors, ...errors];
          const updatedStats = calculateStats(state.comments, updatedErrors);
          
          return {
            importErrors: updatedErrors,
            stats: updatedStats
          };
        });
      },

      updateComment: (id, updates) => {
        set((state) => {
          const updatedComments = state.comments.map(comment =>
            comment._id === id ? { ...comment, ...updates } : comment
          );
          const updatedStats = calculateStats(updatedComments, state.importErrors);
          
          return {
            comments: updatedComments,
            stats: updatedStats
          };
        });
      },

      deleteComment: (id) => {
        set((state) => {
          const updatedComments = state.comments.filter(comment => comment._id !== id);
          const updatedStats = calculateStats(updatedComments, state.importErrors);
          
          return {
            comments: updatedComments,
            stats: updatedStats
          };
        });
      },

      clearComments: () => {
        set({
          comments: [],
          importErrors: [],
          stats: initialStats,
          lastImportId: null
        });
      },

      setImportingState: (isImporting, progress = 0) => {
        set({ isImporting, importProgress: progress });
      },

      setLastImportId: (id) => {
        set({ lastImportId: id });
      },

      refreshStats: () => {
        const { comments, importErrors } = get();
        const updatedStats = calculateStats(comments, importErrors);
        set({ stats: updatedStats });
      },

      // Getters
      getCommentsByStatus: (status) => {
        return get().comments.filter(comment => comment.status === status);
      },

      getCommentsBySentiment: (sentiment) => {
        return get().comments.filter(comment => comment.sentiment === sentiment);
      },

      getCommentsByBatch: (batchId) => {
        return get().comments.filter(comment => comment.batch_id === batchId);
      },

      searchComments: (query) => {
        const { comments } = get();
        const lowercaseQuery = query.toLowerCase();
        
        return comments.filter(comment =>
          comment.content.toLowerCase().includes(lowercaseQuery) ||
          comment.author_name.toLowerCase().includes(lowercaseQuery) ||
          comment.platform.toLowerCase().includes(lowercaseQuery)
        );
      }
    }),
    {
      name: 'comment-store',
      // Only persist essential data, not processing state
      partialize: (state) => ({
        comments: state.comments,
        importErrors: state.importErrors,
        stats: state.stats,
        lastImportId: state.lastImportId
      })
    }
  )
);

/**
 * Calculate statistics from comments and errors
 */
function calculateStats(comments: Comment[], errors: Array<{ data: CommentImportData; error: string }>): CommentStats {
  const stats: CommentStats = {
    total: comments.length,
    byStatus: {
      pending: 0,
      analyzed: 0,
      replied: 0,
      archived: 0
    },
    bySentiment: {
      positive: 0,
      negative: 0,
      neutral: 0
    },
    byPriority: {
      low: 0,
      medium: 0,
      high: 0
    },
    imported: comments.length,
    processed: comments.filter(c => c.status !== 'pending').length,
    errors: errors.length
  };

  // Count by status
  comments.forEach(comment => {
    stats.byStatus[comment.status]++;
    stats.bySentiment[comment.sentiment]++;
    stats.byPriority[comment.priority]++;
  });

  return stats;
}

/**
 * Utility hook for common comment operations
 */
export function useCommentOperations() {
  const store = useCommentStore();

  const importComments = async (commentsData: CommentImportData[]) => {
    store.setImportingState(true, 0);
    
    try {
      // Generate batch ID
      const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const timestamp = new Date().toISOString();
      
      // Convert import data to comments with mock IDs (until database is ready)
      const comments: Comment[] = commentsData.map((data, index) => ({
        _uid: 'user_mock', // Will be replaced with actual user ID
        _id: `comment_${Date.now()}_${index}`,
        _tid: 'comments_table',
        content: data.content,
        author_name: data.author_name,
        author_handle: data.author_handle,
        platform: data.platform,
        batch_id: data.batch_id || batchId,
        sentiment: 'neutral' as const, // Default until analysis
        intent: 'question' as const, // Default until analysis
        key_demands: JSON.stringify([]), // Empty until analysis
        priority: 'medium' as const, // Default priority
        status: 'pending' as const, // Starts as pending
        imported_at: timestamp,
        analyzed_at: ''
      }));

      // Simulate processing delay
      for (let i = 0; i <= comments.length; i++) {
        store.setImportingState(true, (i / comments.length) * 100);
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      store.addComments(comments);
      store.setLastImportId(batchId);
      
      return {
        success: comments,
        errors: []
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Import failed';
      const errors = commentsData.map(data => ({ data, error: errorMessage }));
      store.addImportErrors(errors);
      
      return {
        success: [],
        errors
      };
    } finally {
      store.setImportingState(false, 0);
    }
  };

  return {
    importComments,
    ...store
  };
}