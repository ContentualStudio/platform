function readOptional(value?: string) {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}

// An absent key disables capture rather than failing startup. Rule evaluation
// is the product feature; PostHog is how it is observed. Local and test
// environments must run the evaluator without an analytics credential, so the
// missing key has to be a supported state, not an error.
export default () => {
  const apiKey = readOptional(process.env.POSTHOG_API_KEY);

  return {
    contentEngineObservability: {
      posthog: {
        apiKey,
        host: readOptional(process.env.POSTHOG_HOST) ?? "https://us.i.posthog.com",
        enabled: Boolean(apiKey),
      },
    },
  };
};
