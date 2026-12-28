// Whether the site takes an autosave's answer as a save: it reads the answer as JSON, so a page sent in its place (to
// sign in, say) is a failure to it, whatever the status
export const autosaveWorked = async (res: Response): Promise<boolean> => {
  if (!res.ok) {
    return false;
  }

  try {
    await res.clone().json();
    return true;
  } catch {
    return false;
  }
};
