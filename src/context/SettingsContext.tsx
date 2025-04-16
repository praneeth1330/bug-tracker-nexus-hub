
import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';

type UserSettings = Tables<'user_settings'>;

interface SettingsContextType {
  settings: Partial<UserSettings>;
  updateSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
  saveSettings: () => Promise<boolean>;
  loading: boolean;
}

const defaultSettings: Partial<UserSettings> = {
  language: "en",
  timezone: "utc",
  auto_refresh: true,
  compact_view: false,
  theme: "system",
  font_size: "medium",
  email_notifications: true,
  push_notifications: true,
  bug_assigned: true,
  bug_updated: true,
  bug_comments: true,
  bug_resolved: false,
  login_count: 0,
};

const SettingsContext = createContext<SettingsContextType>({
  settings: defaultSettings,
  updateSettings: async () => {},
  saveSettings: async () => false,
  loading: true,
});

export const useSettings = () => useContext(SettingsContext);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Partial<UserSettings>>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setLoading(false);
          return;
        }
        
        const { data, error } = await supabase
          .from("user_settings")
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
          
        if (data && !error) {
          setSettings(data);
        } else if (error && error.code === 'PGRST116') {
          // If settings don't exist, create default settings with login_count = 0
          const { data: newSettings, error: createError } = await supabase
            .from("user_settings")
            .insert({
              user_id: user.id,
              ...defaultSettings
            })
            .select()
            .single();
            
          if (newSettings && !createError) {
            setSettings(newSettings);
          } else {
            console.error("Error creating settings:", createError);
          }
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSettings();
  }, []);

  useEffect(() => {
    const themeMode = settings.theme || 'system';
    
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (themeMode === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    if (settings.font_size) {
      const fontSizeClass = `text-${settings.font_size}`;
      document.documentElement.classList.remove('text-small', 'text-medium', 'text-large');
      document.documentElement.classList.add(fontSizeClass);
    }

  }, [settings.theme, settings.font_size, loading]);

  useEffect(() => {
    if (settings.theme !== 'system') return;
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [settings.theme]);

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const saveSettings = async (): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication error",
          description: "You must be logged in to save settings",
          variant: "destructive"
        });
        return false;
      }
      
      const settingsToSave = {
        ...settings,
        user_id: user.id
      };
      
      const { error } = await supabase
        .from("user_settings")
        .upsert(settingsToSave, {
          onConflict: 'user_id'
        });
      
      if (error) throw error;
      
      toast({
        title: "Settings saved",
        description: "Your settings have been saved successfully",
      });
      return true;
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error saving settings",
        description: error instanceof Error ? error.message : "Please try again later.",
        variant: "destructive"
      });
      return false;
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, saveSettings, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};
