      serviceTier: undefined
    },
    statusCode: 429,
    responseHeaders: {
      'alt-svc': 'h3=":443"; ma=2592000,h3-29=":443"; ma=2592000',
      'content-encoding': 'gzip',
      'content-length': '621',
      'content-type': 'application/json; charset=UTF-8',
      date: 'Wed, 09 Dec 2026 10:51:43 GMT',
      server: 'scaffolding on HTTPServer2',
      'server-timing': 'gfet4t7; dur=101',
      vary: 'Origin, X-Origin, Referer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'x-gemini-service-tier': 'standard',
      'x-xss-protection': '0'
    },
    responseBody: '{\n' +
      '  "error": {\n' +
      '    "code": 429,\n' +
      '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 16.700923415s.",\n' +
      '    "status": "RESOURCE_EXHAUSTED",\n' +
      '    "details": [\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
      '        "links": [\n' +
      '          {\n' +
      '            "description": "Learn more about Gemini API quotas",\n' +
      '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
      '        "violations": [\n' +
      '          {\n' +
      '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "model": "gemini-3.5-flash-lite",\n' +
      '              "location": "global"\n' +
      '            },\n' +
      '            "quotaValue": "15"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
      '        "retryDelay": "16s"\n' +
      '      }\n' +
      '    ]\n' +
      '  }\n' +
      '}\n',
    isRetryable: true,
    data: { error: [Object] }
  }
}
[findLeads] extraction failed Error [AI_RetryError]: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
Please retry in 16.161722779s.
    at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
    at async (src/lib/tools/find-leads.ts:99:15)
    at async findLeads (src/lib/tools/find-leads.ts:93:9)
    at async Object.execute (src/lib/tools/index.ts:291:18)
  48 |     if (!text.trim() || done()) return;
  49 |     try {
> 50 |       const { object } = await generateObject({
     |                          ^
  51 |         model: chatModel(),
  52 |         schema: z.object({ entities: z.array(entitySchema) }),
  53 |         system: {
  cause: undefined,
  reason: 'maxRetriesExceeded',
  errors: [
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 22.624403069s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 22.624403069s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-3.5-flash-lite",\n' +
        '              "location": "global"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "22s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 20.363685551s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 20.363685551s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-3.5-flash-lite"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "20s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 16.161722779s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 16.161722779s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-3.5-flash-lite",\n' +
        '              "location": "global"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "16s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    }
  ],
  lastError: Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
  Please retry in 16.161722779s.
      at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
      at async (src/lib/tools/find-leads.ts:99:15)
      at async findLeads (src/lib/tools/find-leads.ts:93:9)
      at async Object.execute (src/lib/tools/index.ts:291:18)
    48 |     if (!text.trim() || done()) return;
    49 |     try {
  > 50 |       const { object } = await generateObject({
       |                          ^
    51 |         model: chatModel(),
    52 |         schema: z.object({ entities: z.array(entitySchema) }),
    53 |         system: {
    cause: undefined,
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    requestBodyValues: {
      generationConfig: [Object],
      contents: [Array],
      systemInstruction: [Object],
      safetySettings: undefined,
      tools: undefined,
      toolConfig: undefined,
      cachedContent: undefined,
      labels: undefined,
      serviceTier: undefined
    },
    statusCode: 429,
    responseHeaders: {
      'alt-svc': 'h3=":443"; ma=2592000,h3-29=":443"; ma=2592000',
      'content-encoding': 'gzip',
      'content-length': '621',
      'content-type': 'application/json; charset=UTF-8',
      date: 'Wed, 09 Dec 2026 10:51:43 GMT',
      server: 'scaffolding on HTTPServer2',
      'server-timing': 'gfet4t7; dur=117',
      vary: 'Origin, X-Origin, Referer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'x-gemini-service-tier': 'standard',
      'x-xss-protection': '0'
    },
    responseBody: '{\n' +
      '  "error": {\n' +
      '    "code": 429,\n' +
      '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 16.161722779s.",\n' +
      '    "status": "RESOURCE_EXHAUSTED",\n' +
      '    "details": [\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
      '        "links": [\n' +
      '          {\n' +
      '            "description": "Learn more about Gemini API quotas",\n' +
      '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
      '        "violations": [\n' +
      '          {\n' +
      '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "model": "gemini-3.5-flash-lite",\n' +
      '              "location": "global"\n' +
      '            },\n' +
      '            "quotaValue": "15"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
      '        "retryDelay": "16s"\n' +
      '      }\n' +
      '    ]\n' +
      '  }\n' +
      '}\n',
    isRetryable: true,
    data: { error: [Object] }
  }
}
[findLeads] extraction failed Error [AI_RetryError]: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
Please retry in 15.817816639s.
    at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
    at async (src/lib/tools/find-leads.ts:99:15)
    at async findLeads (src/lib/tools/find-leads.ts:93:9)
    at async Object.execute (src/lib/tools/index.ts:291:18)
  48 |     if (!text.trim() || done()) return;
  49 |     try {
> 50 |       const { object } = await generateObject({
     |                          ^
  51 |         model: chatModel(),
  52 |         schema: z.object({ entities: z.array(entitySchema) }),
  53 |         system: {
  cause: undefined,
  reason: 'maxRetriesExceeded',
  errors: [
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 22.17409677s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 22.17409677s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-3.5-flash-lite"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "22s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 20.028366338s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 20.028366338s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-3.5-flash-lite"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "20s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 15.817816639s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 15.817816639s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-3.5-flash-lite",\n' +
        '              "location": "global"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "15s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    }
  ],
  lastError: Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
  Please retry in 15.817816639s.
      at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
      at async (src/lib/tools/find-leads.ts:99:15)
      at async findLeads (src/lib/tools/find-leads.ts:93:9)
      at async Object.execute (src/lib/tools/index.ts:291:18)
    48 |     if (!text.trim() || done()) return;
    49 |     try {
  > 50 |       const { object } = await generateObject({
       |                          ^
    51 |         model: chatModel(),
    52 |         schema: z.object({ entities: z.array(entitySchema) }),
    53 |         system: {
    cause: undefined,
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    requestBodyValues: {
      generationConfig: [Object],
      contents: [Array],
      systemInstruction: [Object],
      safetySettings: undefined,
      tools: undefined,
      toolConfig: undefined,
      cachedContent: undefined,
      labels: undefined,
      serviceTier: undefined
    },
    statusCode: 429,
    responseHeaders: {
      'alt-svc': 'h3=":443"; ma=2592000,h3-29=":443"; ma=2592000',
      'content-encoding': 'gzip',
      'content-length': '620',
      'content-type': 'application/json; charset=UTF-8',
      date: 'Wed, 09 Dec 2026 10:51:44 GMT',
      server: 'scaffolding on HTTPServer2',
      'server-timing': 'gfet4t7; dur=115',
      vary: 'Origin, X-Origin, Referer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'x-gemini-service-tier': 'standard',
      'x-xss-protection': '0'
    },
    responseBody: '{\n' +
      '  "error": {\n' +
      '    "code": 429,\n' +
      '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 15.817816639s.",\n' +
      '    "status": "RESOURCE_EXHAUSTED",\n' +
      '    "details": [\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
      '        "links": [\n' +
      '          {\n' +
      '            "description": "Learn more about Gemini API quotas",\n' +
      '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
      '        "violations": [\n' +
      '          {\n' +
      '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "model": "gemini-3.5-flash-lite",\n' +
      '              "location": "global"\n' +
      '            },\n' +
      '            "quotaValue": "15"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
      '        "retryDelay": "15s"\n' +
      '      }\n' +
      '    ]\n' +
      '  }\n' +
      '}\n',
    isRetryable: true,
    data: { error: [Object] }
  }
}
[findLeads] extraction failed Error [AI_RetryError]: Failed after 3 attempts. Last error: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
Please retry in 15.539746841s.
    at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
    at async (src/lib/tools/find-leads.ts:99:15)
    at async findLeads (src/lib/tools/find-leads.ts:93:9)
    at async Object.execute (src/lib/tools/index.ts:291:18)
  48 |     if (!text.trim() || done()) return;
  49 |     try {
> 50 |       const { object } = await generateObject({
     |                          ^
  51 |         model: chatModel(),
  52 |         schema: z.object({ entities: z.array(entitySchema) }),
  53 |         system: {
  cause: undefined,
  reason: 'maxRetriesExceeded',
  errors: [
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 21.849395143s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 21.849395143s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-3.5-flash-lite"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "21s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 19.688620499s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 19.688620499s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "model": "gemini-3.5-flash-lite",\n' +
        '              "location": "global"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "19s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    },
    Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
    * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
    Please retry in 15.539746841s.
        at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
        at async (src/lib/tools/find-leads.ts:99:15)
        at async findLeads (src/lib/tools/find-leads.ts:93:9)
        at async Object.execute (src/lib/tools/index.ts:291:18)
      48 |     if (!text.trim() || done()) return;
      49 |     try {
    > 50 |       const { object } = await generateObject({
         |                          ^
      51 |         model: chatModel(),
      52 |         schema: z.object({ entities: z.array(entitySchema) }),
      53 |         system: {
      cause: undefined,
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      requestBodyValues: [Object],
      statusCode: 429,
      responseHeaders: [Object],
      responseBody: '{\n' +
        '  "error": {\n' +
        '    "code": 429,\n' +
        '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 15.539746841s.",\n' +
        '    "status": "RESOURCE_EXHAUSTED",\n' +
        '    "details": [\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
        '        "links": [\n' +
        '          {\n' +
        '            "description": "Learn more about Gemini API quotas",\n' +
        '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
        '        "violations": [\n' +
        '          {\n' +
        '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
        '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
        '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
        '            "quotaDimensions": {\n' +
        '              "location": "global",\n' +
        '              "model": "gemini-3.5-flash-lite"\n' +
        '            },\n' +
        '            "quotaValue": "15"\n' +
        '          }\n' +
        '        ]\n' +
        '      },\n' +
        '      {\n' +
        '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
        '        "retryDelay": "15s"\n' +
        '      }\n' +
        '    ]\n' +
        '  }\n' +
        '}\n',
      isRetryable: true,
      data: [Object]
    }
  ],
  lastError: Error [AI_APICallError]: You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. 
  * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.
  Please retry in 15.539746841s.
      at async extractAndSave (src/lib/tools/find-leads.ts:50:26)
      at async (src/lib/tools/find-leads.ts:99:15)
      at async findLeads (src/lib/tools/find-leads.ts:93:9)
      at async Object.execute (src/lib/tools/index.ts:291:18)
    48 |     if (!text.trim() || done()) return;
    49 |     try {
  > 50 |       const { object } = await generateObject({
       |                          ^
    51 |         model: chatModel(),
    52 |         schema: z.object({ entities: z.array(entitySchema) }),
    53 |         system: {
    cause: undefined,
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    requestBodyValues: {
      generationConfig: [Object],
      contents: [Array],
      systemInstruction: [Object],
      safetySettings: undefined,
      tools: undefined,
      toolConfig: undefined,
      cachedContent: undefined,
      labels: undefined,
      serviceTier: undefined
    },
    statusCode: 429,
    responseHeaders: {
      'alt-svc': 'h3=":443"; ma=2592000,h3-29=":443"; ma=2592000',
      'content-encoding': 'gzip',
      'content-length': '619',
      'content-type': 'application/json; charset=UTF-8',
      date: 'Wed, 09 Dec 2026 10:51:44 GMT',
      server: 'scaffolding on HTTPServer2',
      'server-timing': 'gfet4t7; dur=117',
      vary: 'Origin, X-Origin, Referer',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
      'x-gemini-service-tier': 'standard',
      'x-xss-protection': '0'
    },
    responseBody: '{\n' +
      '  "error": {\n' +
      '    "code": 429,\n' +
      '    "message": "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \\n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15, model: gemini-3.5-flash-lite, description: Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.\\nPlease retry in 15.539746841s.",\n' +
      '    "status": "RESOURCE_EXHAUSTED",\n' +
      '    "details": [\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.Help",\n' +
      '        "links": [\n' +
      '          {\n' +
      '            "description": "Learn more about Gemini API quotas",\n' +
      '            "url": "https://aistudio.google.com/docs/rate-limits"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.QuotaFailure",\n' +
      '        "violations": [\n' +
      '          {\n' +
      '            "description": "Generate content requests per minute limit exceeded on Free Tier. See https://aistudio.google.com/docs/rate-limits.",\n' +
      '            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",\n' +
      '            "quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",\n' +
      '            "quotaDimensions": {\n' +
      '              "location": "global",\n' +
      '              "model": "gemini-3.5-flash-lite"\n' +
      '            },\n' +
      '            "quotaValue": "15"\n' +
      '          }\n' +
      '        ]\n' +
      '      },\n' +
      '      {\n' +
      '        "@type": "type.googleapis.com/google.rpc.RetryInfo",\n' +
      '        "retryDelay": "15s"\n' +
      '      }\n' +
      '    ]\n' +
      '  }\n' +
      '}\n',
    isRetryable: true,
    data: { error: [Object] }
  }
}
 POST /api/chat 200 in 6.8min (next.js: 8ms, application-code: 6.8min)
You exceeded your current quota, please check your plan and billing details. ^C
ayushpratik@192 sales-approach-ai % 