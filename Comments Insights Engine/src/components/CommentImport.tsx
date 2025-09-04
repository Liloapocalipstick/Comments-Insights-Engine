/**
 * Comment Import Component
 * 
 * Handles bulk comment import with support for:
 * - Manual paste (multiple formats)
 * - CSV file upload
 * - Real-time parsing preview
 * - Batch processing and validation
 */

import React, { useState, useRef } from 'react';
import { Upload, FileText, Copy, CheckCircle, AlertCircle, Trash2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { 
  parseBulkComments, 
  parseCSVComments, 
  generateParsePreview,
  validateCommentData,
  type ParseResult 
} from '@/lib/comment-parser';
import { useCommentOperations } from '@/store/comment-store';
import type { CommentImportData } from '@/types/database';

interface CommentImportProps {
  onImportComplete?: (successCount: number, errorCount: number) => void;
}

export function CommentImport({ onImportComplete }: CommentImportProps) {
  const [activeTab, setActiveTab] = useState<'paste' | 'csv'>('paste');
  const [bulkText, setBulkText] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { importComments, isImporting, importProgress } = useCommentOperations();

  // Handle bulk text parsing
  const handleBulkTextChange = (text: string) => {
    setBulkText(text);
    if (text.trim()) {
      const result = parseBulkComments(text);
      setParseResult(result);
      setShowPreview(true);
    } else {
      setParseResult(null);
      setShowPreview(false);
    }
  };

  // Handle CSV file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: "Invalid file type",
        description: "Please select a CSV file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setCsvFile(file);
    parseCSVFile(file);
  };

  // Parse CSV file content
  const parseCSVFile = async (file: File) => {
    try {
      const text = await file.text();
      const result = parseCSVComments(text);
      setParseResult(result);
      setShowPreview(true);
      
      toast({
        title: "CSV parsed successfully",
        description: `Found ${result.success.length} valid comments`,
      });
    } catch (error) {
      toast({
        title: "Error parsing CSV",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  // Process and import comments
  const handleImport = async () => {
    if (!parseResult || parseResult.success.length === 0) {
      toast({
        title: "No comments to import",
        description: "Please add some comments first.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Validate all comments first
      const validationErrors: string[] = [];
      parseResult.success.forEach((comment, index) => {
        const errors = validateCommentData(comment);
        if (errors.length > 0) {
          validationErrors.push(`Comment ${index + 1}: ${errors.join(', ')}`);
        }
      });

      if (validationErrors.length > 0) {
        toast({
          title: "Validation errors",
          description: `${validationErrors.length} comments have issues. Please fix them first.`,
          variant: "destructive",
        });
        return;
      }

      // Import comments using the store
      const result = await importComments(parseResult.success);

      toast({
        title: "Import completed",
        description: `Successfully imported ${result.success.length} comments. ${result.errors.length} errors.`,
      });

      // Reset form
      setBulkText('');
      setCsvFile(null);
      setParseResult(null);
      setShowPreview(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      onImportComplete?.(result.success.length, result.errors.length);

    } catch (error) {
      toast({
        title: "Import failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    }
  };

  // Clear current data
  const handleClear = () => {
    setBulkText('');
    setCsvFile(null);
    setParseResult(null);
    setShowPreview(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Get preview data
  const previewData = parseResult ? generateParsePreview(parseResult) : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Import Comments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'paste' | 'csv')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="paste" className="flex items-center gap-2">
                <Copy className="h-4 w-4" />
                Bulk Paste
              </TabsTrigger>
              <TabsTrigger value="csv" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                CSV Upload
              </TabsTrigger>
            </TabsList>

            <TabsContent value="paste" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Paste Comments</label>
                <p className="text-sm text-muted-foreground">
                  Supports multiple formats: plain text, pipe-separated (Author | Comment | Platform), or simple CSV
                </p>
                <Textarea
                  placeholder="Paste your comments here, one per line...&#10;&#10;Examples:&#10;This is a great product!&#10;John Smith | Love the new features | Twitter&#10;user123, Amazing service, Facebook, https://..."
                  value={bulkText}
                  onChange={(e) => handleBulkTextChange(e.target.value)}
                  className="min-h-[200px] resize-none"
                  disabled={isImporting}
                />
              </div>
            </TabsContent>

            <TabsContent value="csv" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Upload CSV File</label>
                <p className="text-sm text-muted-foreground">
                  Upload a CSV file with columns: Author, Comment, Platform, URL (optional)
                </p>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    ref={fileInputRef}
                    className="hidden"
                    disabled={isImporting}
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isImporting}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Choose CSV File
                  </Button>
                  {csvFile && (
                    <div className="flex items-center gap-2 text-sm">
                      <FileText className="h-4 w-4 text-green-600" />
                      <span>{csvFile.name}</span>
                      <span className="text-muted-foreground">
                        ({(csvFile.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Processing Progress */}
          {isImporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Importing comments...</span>
                <span>{Math.round(importProgress)}%</span>
              </div>
              <Progress value={importProgress} className="w-full" />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <Button
              onClick={handleImport}
              disabled={!parseResult || parseResult.success.length === 0 || isImporting}
              className="flex items-center gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              Import {parseResult?.success.length || 0} Comments
            </Button>
            
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={isImporting}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </Button>

            {parseResult && parseResult.errors.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  const errorReport = parseResult.errors
                    .map(e => `Line ${e.line}: ${e.error} - "${e.content}"`)
                    .join('\n');
                  navigator.clipboard.writeText(errorReport);
                  toast({
                    title: "Error report copied",
                    description: "Parsing errors copied to clipboard",
                  });
                }}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export Errors
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview Section */}
      {showPreview && previewData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Import Preview</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  {previewData.summary.successful} Success
                </Badge>
                {previewData.summary.errors > 0 && (
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                    {previewData.summary.errors} Errors
                  </Badge>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{previewData.summary.total}</div>
                <div className="text-sm text-blue-700">Total Processed</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{previewData.summary.successful}</div>
                <div className="text-sm text-green-700">Valid Comments</div>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{previewData.summary.platforms.length}</div>
                <div className="text-sm text-orange-700">Platforms</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{previewData.summary.authors.length}</div>
                <div className="text-sm text-purple-700">Authors</div>
              </div>
            </div>

            {/* Sample Comments Preview */}
            {previewData.preview.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium">Sample Comments ({previewData.preview.length} of {previewData.summary.successful})</h4>
                <div className="space-y-2">
                  {previewData.preview.map((comment, index) => (
                    <div key={index} className="p-3 border rounded-lg bg-gray-50">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {comment.author_name} 
                            {comment.platform !== 'other' && (
                              <span className="ml-2 text-xs text-gray-500">via {comment.platform}</span>
                            )}
                          </p>
                          <p className="text-sm text-gray-700 mt-1 line-clamp-2">
                            {comment.content}
                          </p>
                        </div>
                        <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Error Preview */}
            {parseResult && parseResult.errors.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  Parsing Errors ({parseResult.errors.length})
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {parseResult.errors.slice(0, 5).map((error, index) => (
                    <div key={index} className="p-3 border border-red-200 rounded-lg bg-red-50">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-red-900">
                            Line {error.line}: {error.error}
                          </p>
                          <p className="text-xs text-red-700 mt-1 truncate">
                            "{error.content}"
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {parseResult.errors.length > 5 && (
                    <p className="text-sm text-gray-500 text-center">
                      ...and {parseResult.errors.length - 5} more errors
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}