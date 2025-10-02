import { describe, it, expect, vi } from 'vitest'
import { AIAnnotationExtractor, SUPPORTED_PURPOSES } from './AIAnnotationExtractor'

// Mock the BrowserOSAdapter
vi.mock('./BrowserOSAdapter', () => ({
  getBrowserOSAdapter: () => ({
    executeJavaScript: vi.fn()
  })
}))

describe('AIAnnotationExtractor', () => {
  it('should be created as singleton', () => {
    const extractor1 = AIAnnotationExtractor.getInstance()
    const extractor2 = AIAnnotationExtractor.getInstance()
    expect(extractor1).toBe(extractor2)
  })

  it('should have supported purposes defined', () => {
    expect(SUPPORTED_PURPOSES).toContain('user_input')
    expect(SUPPORTED_PURPOSES).toContain('navigation')
    expect(SUPPORTED_PURPOSES).toContain('form_submission')
    expect(SUPPORTED_PURPOSES.length).toBeGreaterThan(10)
  })

  it('should handle empty results gracefully', async () => {
    const { getBrowserOSAdapter } = await import('./BrowserOSAdapter')
    const mockBrowserOS = getBrowserOSAdapter()
    vi.mocked(mockBrowserOS.executeJavaScript).mockResolvedValue([])

    const extractor = AIAnnotationExtractor.getInstance()
    const result = await extractor.extractAnnotations(123)
    
    expect(result).toEqual([])
  })

  it('should filter annotations by supported purposes', async () => {
    const { getBrowserOSAdapter } = await import('./BrowserOSAdapter')
    const mockBrowserOS = getBrowserOSAdapter()
    
    const mockAnnotations = [
      {
        id: 'test-1',
        purpose: 'user_input',
        tagName: 'input',
        textContent: 'Test input',
        visible: true,
        interactive: true,
        timestamp: Date.now()
      },
      {
        id: 'test-2', 
        purpose: 'invalid_purpose',
        tagName: 'div',
        textContent: 'Test div',
        visible: true,
        interactive: false,
        timestamp: Date.now()
      }
    ]
    
    vi.mocked(mockBrowserOS.executeJavaScript).mockResolvedValue(mockAnnotations)

    const extractor = AIAnnotationExtractor.getInstance()
    const result = await extractor.extractAnnotations(123)
    
    expect(result).toHaveLength(1)
    expect(result[0].purpose).toBe('user_input')
  })
})
