const OpenAI = require('openai');

/**
 * LLM Explainer using OpenAI ChatGPT API
 */
class OpenAIExplainer {
  constructor(apiKey) {
    this.openai = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
    
    // Configuration
    this.model = 'gpt-3.5-turbo'; // or 'gpt-4', 'gpt-3.5-turbo'
    this.maxTokens = 500;
    this.temperature = 0.3; // Lower for more focused, deterministic responses
  }
  
  /**
   * Construct a detailed prompt for ChatGPT
   */
  constructPrompt(diff, filename, classification) {
    return `You are an expert React developer and code reviewer analyzing a code change in real-time during development.

File: ${filename}
Change Classification: ${classification.type}
Reason: ${classification.reason}

Code Diff:
\`\`\`diff
${diff}
\`\`\`

Analyze this change and provide a concise explanation focusing on:

1. **Behavioral Impact**: What changed functionally, not just syntactically?
2. **Performance Implications**: Will this affect rendering performance, memory usage, or runtime efficiency?
3. **Potential Issues**: Are there any bugs, race conditions, stale closures, or anti-patterns?
4. **Best Practices**: Brief suggestions for improvement if applicable.

Format your response as a JSON object with this structure:
{
  "summary": "Brief one-line summary of the change",
  "details": [
    "First key implication or observation",
    "Second key implication or observation",
    "Additional important points..."
  ],
  "severity": "info" or "warning" or "error",
  "suggestions": [
    "Optional improvement suggestions"
  ]
}

Keep it concise and actionable. Focus on non-obvious implications that a developer might miss.`;
  }

  /**
   * Call the OpenAI API and get explanation
   */
  async explain(diff, filename, classification) {
    try {
      const prompt = this.constructPrompt(diff, filename, classification);
      
      console.log('Calling OpenAI API...');
      const startTime = Date.now();

      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert React developer who provides concise, actionable code reviews focusing on non-obvious implications.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        response_format: { type: "json_object" } // Request JSON response
      });

      const latency = Date.now() - startTime;
      console.log(`OpenAI API response received in ${latency}ms`);

      // Extract and parse the response
      const responseText = completion.choices[0].message.content;
      const explanation = this.parseResponse(responseText);

      // Log token usage for cost tracking
      console.log('Token usage:', {
        prompt: completion.usage.prompt_tokens,
        completion: completion.usage.completion_tokens,
        total: completion.usage.total_tokens
      });

      return explanation;

    } catch (error) {
      console.error('Error calling OpenAI API:', error);
      
      // Fallback to basic explanation
      return this.fallbackExplanation(classification);
    }
  }

  /**
   * Parse ChatGPT's response and extract structured explanation
   */
  parseResponse(responseText) {
    try {
      // Try to parse as JSON directly
      const parsed = JSON.parse(responseText);
      return {
        summary: parsed.summary || 'Code change detected',
        details: parsed.details || [],
        severity: parsed.severity || 'info',
        suggestions: parsed.suggestions || []
      };
    } catch (e) {
      console.error('Error parsing ChatGPT response:', e);
      
      // Try to extract JSON from markdown code blocks
      const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          return {
            summary: parsed.summary || 'Code change detected',
            details: parsed.details || [],
            severity: parsed.severity || 'info',
            suggestions: parsed.suggestions || []
          };
        } catch (e2) {
          console.error('Error parsing extracted JSON:', e2);
        }
      }
    }

    // If all parsing fails, return the raw response
    return {
      summary: 'Code change analysis',
      details: [responseText],
      severity: 'info'
    };
  }

  /**
   * Fallback explanation if API fails
   */
  fallbackExplanation(classification) {
    return {
      summary: `${classification.type} change detected`,
      details: [
        classification.reason,
        'Unable to generate detailed analysis at this time.',
        'Please review the changes manually.'
      ],
      severity: 'info'
    };
  }
}

/**
 * Cost-aware wrapper with rate limiting and budgeting
 */
class CostAwareOpenAIExplainer extends OpenAIExplainer {
  constructor(apiKey, options = {}) {
    super(apiKey);
    
    // Cost management
    this.maxCallsPerHour = options.maxCallsPerHour || 60;
    this.maxDailyCost = options.maxDailyCost || 5.0; // $5 per day
    this.callHistory = [];
    this.totalCost = 0;
    
    // Pricing for GPT-4 Turbo (update based on current rates)
    // See: https://openai.com/pricing
    this.inputTokenCost = 0.01 / 1000;   // $0.01 per 1K input tokens
    this.outputTokenCost = 0.03 / 1000;  // $0.03 per 1K output tokens
    
    // For GPT-3.5 Turbo (cheaper alternative):
    // this.inputTokenCost = 0.0005 / 1000;  // $0.0005 per 1K input tokens
    // this.outputTokenCost = 0.0015 / 1000; // $0.0015 per 1K output tokens
  }

  /**
   * Check if we can make an API call based on budget and rate limits
   */
  canMakeCall() {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);
    
    // Clean up old entries
    this.callHistory = this.callHistory.filter(time => time > oneHourAgo);
    
    // Check rate limit
    if (this.callHistory.length >= this.maxCallsPerHour) {
      console.log('Rate limit reached. Skipping LLM call.');
      return false;
    }
    
    // Check daily budget
    if (this.totalCost >= this.maxDailyCost) {
      console.log('Daily budget exceeded. Skipping LLM call.');
      return false;
    }
    
    return true;
  }

  /**
   * Track cost of API call
   */
  trackCost(promptTokens, completionTokens) {
    const cost = (promptTokens * this.inputTokenCost) + 
                 (completionTokens * this.outputTokenCost);
    this.totalCost += cost;
    this.callHistory.push(Date.now());
    
    console.log(`API call cost: $${cost.toFixed(4)}`);
    console.log(`Total daily cost: $${this.totalCost.toFixed(4)}`);
    
    return cost;
  }

  /**
   * Override explain method with cost awareness
   */
  async explain(diff, filename, classification) {
    // Check if we should skip this call
    if (!this.canMakeCall()) {
      return this.fallbackExplanation(classification);
    }

    try {
      const prompt = this.constructPrompt(diff, filename, classification);
      
      console.log('Calling OpenAI API...');
      const startTime = Date.now();

      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert React developer who provides concise, actionable code reviews focusing on non-obvious implications.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        response_format: { type: "json_object" }
      });

      const latency = Date.now() - startTime;
      console.log(`OpenAI API response received in ${latency}ms`);

      // Track cost
      this.trackCost(
        completion.usage.prompt_tokens,
        completion.usage.completion_tokens
      );

      // Extract and parse the response
      const responseText = completion.choices[0].message.content;
      const explanation = this.parseResponse(responseText);

      return explanation;

    } catch (error) {
      console.error('Error calling OpenAI API:', error);
      return this.fallbackExplanation(classification);
    }
  }

  /**
   * Get cost statistics
   */
  getStats() {
    return {
      callsThisHour: this.callHistory.length,
      maxCallsPerHour: this.maxCallsPerHour,
      totalDailyCost: this.totalCost,
      maxDailyCost: this.maxDailyCost,
      remainingCalls: Math.max(0, this.maxCallsPerHour - this.callHistory.length),
      remainingBudget: Math.max(0, this.maxDailyCost - this.totalCost)
    };
  }
}

/**
 * Example usage in watcher.js:
 * 
 * // At the top of watcher.js, replace the LLMExplainer import:
 * const { CostAwareOpenAIExplainer } = require('./openai-llm-explainer');
 * 
 * // In CodeWatcher constructor, replace this.explainer:
 * this.explainer = new CostAwareOpenAIExplainer(process.env.OPENAI_API_KEY, {
 *   maxCallsPerHour: 60,
 *   maxDailyCost: 5.0
 * });
 * 
 * 
 */


module.exports = {
  OpenAIExplainer,
  CostAwareOpenAIExplainer
};