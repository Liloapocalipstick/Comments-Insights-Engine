/**
 * Batch Processing Hook
 * 
 * Manages batch operations for comment import, validation, and storage
 * with progress tracking and error handling.
 */

import { useState, useCallback } from 'react';
import { batchOperations } from '@/lib/database';
import type { CommentImportData, Comment } from '@/types/database';

export interface BatchProcessingState {
  isProcessing: boolean;
  progress: number; // 0-100
  currentStep: string;
  processed: number;
  total: number;
  errors: Array<{ data: CommentImportData; error: string }>;
  results: Comment[];
}

export interface BatchProcessingOptions {
  batchSize?: number;
  validateBeforeImport?: boolean;
  onProgress?: (state: BatchProcessingState) => void;
  onStepChange?: (step: string) => void;
}

const defaultOptions: Required<BatchProcessingOptions> = {
  batchSize: 10,
  validateBeforeImport: true,
  onProgress: () => {},
  onStepChange: () => {}
};

export function useBatchProcessor(options: BatchProcessingOptions = {}) {
  const opts = { ...defaultOptions, ...options };
  
  const [state, setState] = useState<BatchProcessingState>({
    isProcessing: false,
    progress: 0,
    currentStep: 'idle',
    processed: 0,
    total: 0,
    errors: [],
    results: []
  });

  const updateState = useCallback((updates: Partial<BatchProcessingState>) => {
    setState(prev => {
      const newState = { ...prev, ...updates };
      opts.onProgress(newState);
      return newState;
    });
  }, [opts]);

  const setStep = useCallback((step: string) => {
    updateState({ currentStep: step });
    opts.onStepChange(step);
  }, [updateState, opts]);

  /**
   * Process comments in batches with progress tracking
   */
  const processComments = useCallback(async (comments: CommentImportData[]): Promise<{
    success: Comment[];
    errors: Array<{ data: CommentImportData; error: string }>;
  }> => {
    if (comments.length === 0) {
      throw new Error('No comments to process');
    }

    updateState({
      isProcessing: true,
      progress: 0,
      processed: 0,
      total: comments.length,
      errors: [],
      results: []
    });

    try {
      setStep('Validating comments...');
      
      // Step 1: Validation (if enabled)
      let validComments = comments;
      if (opts.validateBeforeImport) {
        validComments = await validateComments(comments);
      }

      setStep('Processing batches...');
      
      // Step 2: Process in batches
      const batches = createBatches(validComments, opts.batchSize);
      const allResults = { success: [] as Comment[], errors: [] as any[] };

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        const batchNumber = i + 1;
        
        setStep(`Processing batch ${batchNumber} of ${batches.length}...`);
        
        try {
          const batchResult = await batchOperations.importComments(batch);
          allResults.success.push(...batchResult.success);
          allResults.errors.push(...batchResult.errors);

          const processed = (i + 1) * opts.batchSize;
          const progress = Math.min((processed / comments.length) * 100, 100);
          
          updateState({
            processed: Math.min(processed, comments.length),
            progress,
            results: allResults.success,
            errors: allResults.errors
          });

          // Small delay to prevent overwhelming the system
          if (i < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }

        } catch (error) {
          // Handle batch error - add all batch items to errors
          const batchError = error instanceof Error ? error.message : 'Batch processing failed';
          batch.forEach(comment => {
            allResults.errors.push({ data: comment, error: batchError });
          });
        }
      }

      setStep('Completed');
      updateState({
        isProcessing: false,
        progress: 100,
        processed: comments.length,
        currentStep: 'completed'
      });

      return allResults;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Processing failed';
      setStep(`Error: ${errorMessage}`);
      
      updateState({
        isProcessing: false,
        currentStep: 'error'
      });

      throw error;
    }
  }, [updateState, setStep, opts]);

  /**
   * Validate comments before processing
   */
  const validateComments = async (comments: CommentImportData[]): Promise<CommentImportData[]> => {
    const validComments: CommentImportData[] = [];
    const validationErrors: Array<{ data: CommentImportData; error: string }> = [];

    for (const comment of comments) {
      try {
        // Basic validation
        if (!comment.content?.trim()) {
          throw new Error('Comment content is required');
        }

        if (comment.content.length > 5000) {
          throw new Error('Comment content too long (max 5000 characters)');
        }

        if (comment.author_name && comment.author_name.length > 100) {
          throw new Error('Author name too long (max 100 characters)');
        }

        // Additional business logic validation could go here
        validComments.push(comment);

      } catch (error) {
        validationErrors.push({
          data: comment,
          error: error instanceof Error ? error.message : 'Validation failed'
        });
      }
    }

    updateState({ errors: validationErrors });
    return validComments;
  };

  /**
   * Create batches from comment array
   */
  const createBatches = <T>(items: T[], batchSize: number): T[][] => {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    return batches;
  };

  /**
   * Reset processor state
   */
  const reset = useCallback(() => {
    setState({
      isProcessing: false,
      progress: 0,
      currentStep: 'idle',
      processed: 0,
      total: 0,
      errors: [],
      results: []
    });
  }, []);

  /**
   * Cancel current processing (if possible)
   */
  const cancel = useCallback(() => {
    if (state.isProcessing) {
      updateState({
        isProcessing: false,
        currentStep: 'cancelled'
      });
    }
  }, [state.isProcessing, updateState]);

  return {
    state,
    processComments,
    reset,
    cancel,
    
    // Computed values
    isIdle: state.currentStep === 'idle',
    isCompleted: state.currentStep === 'completed',
    hasErrors: state.errors.length > 0,
    successRate: state.total > 0 ? ((state.total - state.errors.length) / state.total) * 100 : 0
  };
}