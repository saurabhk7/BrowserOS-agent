import { z } from 'zod'

// AI Annotation data structure based on the provided framework
export const AIAnnotationSchema = z.object({
  id: z.string(),  // data-ai-id
  purpose: z.string(),  // data-ai-purpose
  nodeId: z.string().optional(),  // data-ai-node-id for direct DOM interaction
  description: z.string().optional(),  // data-ai-description
  workflow: z.string().optional(),  // data-ai-workflow
  priority: z.number().optional(),  // data-ai-priority
  includeExport: z.boolean().optional(),  // data-ai-include-export
  context: z.record(z.unknown()).optional(),  // data-ai-context (parsed JSON)
  metadata: z.record(z.unknown()).optional(),  // data-ai-metadata (parsed JSON)
  tagName: z.string(),  // HTML tag name
  textContent: z.string(),  // Element text content
  visible: z.boolean(),  // Whether element is visible
  interactive: z.boolean(),  // Whether element is interactive
  timestamp: z.number()  // When annotation was extracted
})

export type AIAnnotation = z.infer<typeof AIAnnotationSchema>

// Supported purposes from the framework
export const SUPPORTED_PURPOSES = [
  'purchase', 'navigation', 'form_submission', 'content_display',
  'search', 'filter', 'authentication', 'content_identification',
  'pricing_information', 'user_feedback', 'user_input', 'action_trigger',
  'data_selection', 'media_interaction', 'social_action', 'notification_action',
  'settings_control', 'help_support', 'download_action', 'upload_action'
] as const

export type SupportedPurpose = typeof SUPPORTED_PURPOSES[number]

/**
 * AI Annotation Extractor
 * Extracts AI annotations from DOM elements using JavaScript execution
 */
export class AIAnnotationExtractor {
  private static instance: AIAnnotationExtractor | null = null

  private constructor() {}

  static getInstance(): AIAnnotationExtractor {
    if (!AIAnnotationExtractor.instance) {
      AIAnnotationExtractor.instance = new AIAnnotationExtractor()
    }
    return AIAnnotationExtractor.instance
  }

  /**
   * Extract AI annotations from the current page
   */
  async extractAnnotations(tabId: number): Promise<AIAnnotation[]> {
    try {
      console.log(`[AIAnnotationExtractor] Scanning for AI annotations in tab ${tabId}...`)
      
      const extractScript = `
        (function() {
          const annotations = [];
          const elements = document.querySelectorAll('[data-ai-annotation="true"]');
          
          elements.forEach(element => {
            try {
              const aiId = element.getAttribute('data-ai-id') || '';
              const aiNodeId = element.getAttribute('data-ai-node-id');
              const finalNodeId = aiNodeId || aiId || null;
              
              console.log('[AIAnnotationExtractor] Element ' + aiId + ': data-ai-node-id="' + aiNodeId + '", final nodeId="' + finalNodeId + '"');
              
              const annotation = {
                id: aiId,
                purpose: element.getAttribute('data-ai-purpose') || '',
                nodeId: finalNodeId,
                description: element.getAttribute('data-ai-description') || null,
                workflow: element.getAttribute('data-ai-workflow') || null,
                priority: element.getAttribute('data-ai-priority') ? parseInt(element.getAttribute('data-ai-priority')) : null,
                includeExport: element.getAttribute('data-ai-include-export') === 'true',
                context: null,
                metadata: null,
                tagName: element.tagName.toLowerCase(),
                textContent: element.textContent?.trim() || '',
                visible: true,
                interactive: false,
                timestamp: Date.now()
              };

              // Parse context JSON
              const contextString = element.getAttribute('data-ai-context');
              if (contextString) {
                try {
                  annotation.context = JSON.parse(contextString);
                } catch (e) {
                  console.warn('Failed to parse data-ai-context:', e);
                }
              }

              // Parse metadata JSON
              const metadataString = element.getAttribute('data-ai-metadata');
              if (metadataString) {
                try {
                  annotation.metadata = JSON.parse(metadataString);
                } catch (e) {
                  console.warn('Failed to parse data-ai-metadata:', e);
                }
              }

              // Check visibility
              const style = window.getComputedStyle(element);
              annotation.visible = style.display !== 'none' && 
                                 style.visibility !== 'hidden' && 
                                 style.opacity !== '0';

              // Check interactivity
              const interactiveTags = ['button', 'a', 'input', 'select', 'textarea', 'form'];
              annotation.interactive = interactiveTags.includes(element.tagName.toLowerCase()) ||
                                    element.hasAttribute('onclick') ||
                                    element.hasAttribute('onchange') ||
                                    element.hasAttribute('onsubmit') ||
                                    element.hasAttribute('tabindex');

              // Only include if it has required fields
              if (annotation.id && annotation.purpose) {
                annotations.push(annotation);
              }
            } catch (error) {
              console.warn('Error processing AI annotation element:', error);
            }
          });

          return annotations;
        })();
      `

      // Use BrowserOSAdapter's executeJavaScript method
      const { getBrowserOSAdapter } = await import('./BrowserOSAdapter')
      const browserOS = getBrowserOSAdapter()
      const result = await browserOS.executeJavaScript(tabId, extractScript)

      if (result && Array.isArray(result)) {
        const annotations = result as AIAnnotation[]
        const filteredAnnotations = annotations.filter(annotation => 
          annotation.id && 
          annotation.purpose && 
          SUPPORTED_PURPOSES.includes(annotation.purpose as SupportedPurpose)
        )
        
        console.log(`[AIAnnotationExtractor] Found ${filteredAnnotations.length} valid AI annotations (${annotations.length} total scanned)`)
        if (filteredAnnotations.length > 0) {
          const purposes = [...new Set(filteredAnnotations.map(a => a.purpose))]
          console.log(`[AIAnnotationExtractor] Annotation purposes: ${purposes.join(', ')}`)
        }
        
        return filteredAnnotations
      }

      console.log(`[AIAnnotationExtractor] No AI annotations found in tab ${tabId}`)
      return []
    } catch (error) {
      console.error('Failed to extract AI annotations:', error)
      return []
    }
  }

  /**
   * Get annotations grouped by purpose
   */
  async getAnnotationsByPurpose(tabId: number): Promise<Record<string, AIAnnotation[]>> {
    const annotations = await this.extractAnnotations(tabId)
    const grouped: Record<string, AIAnnotation[]> = {}

    annotations.forEach(annotation => {
      if (!grouped[annotation.purpose]) {
        grouped[annotation.purpose] = []
      }
      grouped[annotation.purpose].push(annotation)
    })

    return grouped
  }

  /**
   * Get annotations for a specific purpose
   */
  async getAnnotationsByPurposeType(tabId: number, purpose: SupportedPurpose): Promise<AIAnnotation[]> {
    const annotations = await this.extractAnnotations(tabId)
    return annotations.filter(annotation => annotation.purpose === purpose)
  }

  /**
   * Get annotation by ID
   */
  async getAnnotationById(tabId: number, id: string): Promise<AIAnnotation | null> {
    const annotations = await this.extractAnnotations(tabId)
    return annotations.find(annotation => annotation.id === id) || null
  }

  /**
   * Get annotation by node ID (for direct DOM interaction)
   */
  async getAnnotationByNodeId(tabId: number, nodeId: string): Promise<AIAnnotation | null> {
    const annotations = await this.extractAnnotations(tabId)
    console.log(`[AIAnnotationExtractor] Looking for nodeId "${nodeId}" in ${annotations.length} annotations`)
    console.log(`[AIAnnotationExtractor] Available nodeIds:`, annotations.map(a => ({ id: a.id, nodeId: a.nodeId, purpose: a.purpose })))
    const found = annotations.find(annotation => annotation.nodeId === nodeId)
    console.log(`[AIAnnotationExtractor] Found annotation:`, found)
    return found || null
  }
}

// Export singleton instance getter
export const getAIAnnotationExtractor = () => AIAnnotationExtractor.getInstance()
