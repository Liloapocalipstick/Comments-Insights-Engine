import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { CommentImport } from '@/components/CommentImport';
import { useCommentStore } from '@/store/comment-store';
import {
  Upload,
  Brain,
  MessageSquare,
  Copy,
  Download,
  FileText,
  Smile,
  Meh,
  Frown,
  Sparkles,
  User,
  Briefcase,
  Heart,
  BarChart3,
  Clock,
  Settings,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';

export default function HomePage() {
  const { toast } = useToast();
  const [selectedTone, setSelectedTone] = useState('professional');
  const { comments, stats } = useCommentStore();

  // Mock data for demonstration
  const mockComments = [
    {
      id: 1,
      text: "This product is amazing! Best purchase I've made this year. Highly recommend to everyone!",
      sentiment: 'positive',
      intent: 'praise',
      keyDemands: ['product quality', 'recommendation'],
      reply: "Thank you so much for your wonderful feedback! We're thrilled to hear that you're loving the product. Your recommendation means the world to us! 🌟",
      processed: true
    },
    {
      id: 2,
      text: "The delivery was late and the package was damaged. Very disappointed with the service.",
      sentiment: 'negative',
      intent: 'complaint',
      keyDemands: ['delivery issues', 'packaging quality', 'service improvement'],
      reply: "We sincerely apologize for the delayed delivery and damaged packaging. This doesn't meet our standards. We'll investigate this immediately and ensure better service going forward. Please contact our support team for a resolution.",
      processed: true
    },
    {
      id: 3,
      text: "Can you tell me more about the warranty policy? Also, do you ship internationally?",
      sentiment: 'neutral',
      intent: 'inquiry',
      keyDemands: ['warranty information', 'shipping policy'],
      reply: "Great questions! Our products come with a comprehensive 2-year warranty covering manufacturing defects. We do ship internationally to over 50 countries. You can find detailed shipping rates and warranty terms on our website's help section.",
      processed: true
    }
  ];

  const mockTemplates = [
    { id: 1, name: 'Thank You Response', category: 'positive', template: 'Thank you so much for your {sentiment} feedback! We truly appreciate {specific_point}.' },
    { id: 2, name: 'Apology & Resolution', category: 'negative', template: 'We sincerely apologize for {issue}. We\'re taking immediate action to {resolution}.' },
    { id: 3, name: 'Information Request', category: 'neutral', template: 'Thanks for your question about {topic}. Here\'s what you need to know: {information}.' }
  ];

  const handlePlaceholderAction = (action: string) => {
    toast({
      title: "Feature Coming Soon",
      description: `${action} will be available in a later phase.`,
    });
  };

  const handleImportComplete = (successCount: number, errorCount: number) => {
    toast({
      title: "Import Complete",
      description: `Successfully imported ${successCount} comments. ${errorCount} errors.`,
    });
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <Smile className="h-4 w-4 text-green-600" />;
      case 'negative': return <Frown className="h-4 w-4 text-red-600" />;
      default: return <Meh className="h-4 w-4 text-yellow-600" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'sentiment-positive';
      case 'negative': return 'sentiment-negative';
      default: return 'sentiment-neutral';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">Smart Comment Manager</h1>
                <p className="text-sm text-muted-foreground">AI-Powered Reply Generation</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => handlePlaceholderAction('Settings')}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
              <Button size="sm">
                <Sparkles className="h-4 w-4 mr-2" />
                Upgrade
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Import Section */}
            <CommentImport onImportComplete={handleImportComplete} />

            {/* Processing Results */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center space-x-2">
                      <BarChart3 className="h-5 w-5 text-primary" />
                      <span>Analysis Results</span>
                    </CardTitle>
                    <CardDescription>AI-powered sentiment analysis and reply generation</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Select value={selectedTone} onValueChange={setSelectedTone}>
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="professional">
                          <div className="flex items-center">
                            <Briefcase className="h-4 w-4 mr-2" />
                            Professional
                          </div>
                        </SelectItem>
                        <SelectItem value="friendly">
                          <div className="flex items-center">
                            <Heart className="h-4 w-4 mr-2" />
                            Friendly
                          </div>
                        </SelectItem>
                        <SelectItem value="humorous">
                          <div className="flex items-center">
                            <Smile className="h-4 w-4 mr-2" />
                            Humorous
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={() => handlePlaceholderAction('Copy All Replies')}>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy All
                    </Button>
                    <Button variant="outline" onClick={() => handlePlaceholderAction('Export Results')}>
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {comments.length === 0 ? (
                    <div className="text-center py-8">
                      <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No comments imported yet</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Use the import section above to add comments for processing
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Show imported comments */}
                      {comments.slice(0, 10).map((comment) => (
                        <div key={comment._id} className="comment-card space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                {getSentimentIcon(comment.sentiment)}
                                <Badge variant="outline" className={getSentimentColor(comment.sentiment)}>
                                  {comment.sentiment}
                                </Badge>
                                <Badge variant="secondary">{comment.intent}</Badge>
                                <Badge variant="outline" className="text-xs">
                                  {comment.author_name}
                                </Badge>
                                {comment.platform !== 'other' && (
                                  <Badge variant="outline" className="text-xs">
                                    {comment.platform}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-foreground mb-2">{comment.content}</p>
                              <div className="text-xs text-muted-foreground">
                                <strong>Status:</strong> {comment.status} • 
                                <strong> Priority:</strong> {comment.priority} • 
                                <strong> Imported:</strong> {new Date(comment.imported_at).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          
                          <div className="reply-preview">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-medium text-muted-foreground">
                                {comment.status === 'pending' ? 'Awaiting Analysis' : `Generated Reply (${selectedTone})`}
                              </span>
                              <div className="flex items-center space-x-1">
                                <Button size="sm" variant="ghost" onClick={() => handlePlaceholderAction('Analyze Comment')}>
                                  <Brain className="h-3 w-3" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => handlePlaceholderAction('Generate Reply')}>
                                  <Sparkles className="h-3 w-3" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => handlePlaceholderAction('Copy')}>
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            {comment.status === 'pending' ? (
                              <p className="text-sm text-muted-foreground italic">
                                AI analysis and reply generation will be available in Phase 4
                              </p>
                            ) : (
                              <p className="text-sm">Reply will be generated here...</p>
                            )}
                          </div>
                        </div>
                      ))}
                      
                      {comments.length > 10 && (
                        <div className="text-center py-4">
                          <Button variant="outline" onClick={() => handlePlaceholderAction('View All Comments')}>
                            View {comments.length - 10} More Comments
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Right Column */}
          <div className="space-y-6">
            {/* Stats Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Processing Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="text-2xl font-bold text-blue-700">{stats.imported}</div>
                    <div className="text-sm text-blue-600">Imported</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-2xl font-bold text-green-700">{stats.bySentiment.positive}</div>
                    <div className="text-sm text-green-600">Positive</div>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="text-2xl font-bold text-yellow-700">{stats.bySentiment.neutral}</div>
                    <div className="text-sm text-yellow-600">Neutral</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                    <div className="text-2xl font-bold text-red-700">{stats.bySentiment.negative}</div>
                    <div className="text-sm text-red-600">Negative</div>
                  </div>
                  {stats.errors > 0 && (
                    <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <div className="text-2xl font-bold text-orange-700">{stats.errors}</div>
                      <div className="text-sm text-orange-600">Errors</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Template Library */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Reply Templates</CardTitle>
                  <Button size="sm" variant="outline" onClick={() => handlePlaceholderAction('Add Template')}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription>Manage your reply templates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockTemplates.map((template) => (
                    <div key={template.id} className="p-3 border border-border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">{template.name}</span>
                        <div className="flex items-center space-x-1">
                          <Button size="sm" variant="ghost" onClick={() => handlePlaceholderAction('Edit Template')}>
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handlePlaceholderAction('Delete Template')}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <Badge variant="outline" className="mb-2">{template.category}</Badge>
                      <p className="text-xs text-muted-foreground line-clamp-2">{template.template}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-lg">
                  <Clock className="h-5 w-5" />
                  <span>Recent Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <span className="text-muted-foreground">Imported {stats.imported} comments</span>
                    <span className="text-xs text-muted-foreground ml-auto">Just now</span>
                  </div>
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-muted-foreground">Generated 3 replies</span>
                    <span className="text-xs text-muted-foreground ml-auto">Just now</span>
                  </div>
                  <div className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full"></div>
                    <span className="text-muted-foreground">Template library updated</span>
                    <span className="text-xs text-muted-foreground ml-auto">5 min ago</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handlePlaceholderAction('View History')}>
                    <Clock className="h-4 w-4 mr-2" />
                    View Reply History
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handlePlaceholderAction('Manage Presets')}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Manage Presets
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handlePlaceholderAction('Export All')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export All Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}