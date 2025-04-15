
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }
        
        if (session) {
          navigate('/dashboard');
        } else {
          navigate('/auth');
        }
      } catch (error: any) {
        console.error('Session check error:', error);
        toast({
          title: 'Authentication Error',
          description: error.message || 'Failed to check authentication status',
          variant: 'destructive'
        });
        navigate('/auth');
      }
    };
    
    checkSession();
  }, [navigate, toast]);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );
};

export default Index;
