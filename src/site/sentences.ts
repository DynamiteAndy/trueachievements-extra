// Sentences the site writes in its own posts: the walkthrough team's posts that link a thread's walkthrough
export const SentencesRegex = {
  // Each ends in an optional full stop
  discussWalkthrough: /^Please use this thread to discuss the .* walkthrough\.?$/,
  // Its link named after the walkthrough, or, in some old threads (G-Force's), written out as its address
  walkthroughPublished:
    /^The walkthrough has now been published\.(?:\n\n)?You can find it here: (?:.* Walkthrough\.?|https?:\/\/\S+)$/
};
