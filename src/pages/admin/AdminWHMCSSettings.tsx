import { useEffect, useState } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Key,
  Link,
  TestTube2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { whmcsApi } from "@/lib/whmcs-api";

const AdminWHMCSSettings = () => {
  const { toast } = useToast();
  const { token } = useAdmin();
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean;
    message: string;
    lastTested: Date | null;
  }>({
    connected: false,
    message: "Not tested",
    lastTested: null,
  });

  const [config, setConfig] = useState({
    apiUrl: "",
    identifier: "",
    secret: "",
  });

  useEffect(() => {
    if (token) {
      whmcsApi.setToken(token);
    }
    // Load current config (in a real app, you'd fetch this from your backend)
    // For now, we'll use placeholder values
    setConfig({
      apiUrl: "https://client.infinitivecloud.com/includes/api.php",
      identifier: "nw3gXbfhcV5arR6pcAtJooYh4Nn8hnE7",
      secret: "••••••••••••••••••••••••••••••••", // Masked for security
    });
  }, [token]);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const result = await whmcsApi.testConnection();
      setConnectionStatus({
        connected: result.success,
        message: result.message || (result.success ? "Connected successfully" : "Connection failed"),
        lastTested: new Date(),
      });

      toast({
        title: result.success ? "Connection Successful" : "Connection Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
    } catch (error: any) {
      setConnectionStatus({
        connected: false,
        message: error.message || "Connection failed",
        lastTested: new Date(),
      });

      toast({
        title: "Connection Failed",
        description: error.message,
        variant: "destructive",
      });
    }
    setTesting(false);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // In a real app, you'd save this to your backend
      // For now, we'll just simulate a save
      await new Promise(resolve => setTimeout(resolve, 1000));

      setSaved(true);
      toast({
        title: "Settings Saved",
        description: "WHMCS API configuration has been updated",
      });
      setTimeout(() => setSaved(false), 3000);
    } catch (error: any) {
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">WHMCS API Settings</h1>
          <p className="text-slate-400 text-sm mt-1">
            Configure your WHMCS API connection for product management
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleTestConnection}
            disabled={testing}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            {testing ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <TestTube2 className="w-4 h-4 mr-2" />
            )}
            {testing ? "Testing..." : "Test Connection"}
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={loading}
            className="btn-gradient font-bold"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : saved ? (
              <CheckCircle2 className="w-4 h-4 mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {loading ? "Saving..." : saved ? "Saved!" : "Save Settings"}
          </Button>
        </div>
      </div>

      <Card className="bg-blue-500/5 border-blue-500/20">
        <CardContent className="p-4 flex gap-3">
          <AlertCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-blue-300 text-xs leading-relaxed">
            These settings control the connection to your WHMCS installation. All product, order, and client
            management operations are performed through this API connection. Keep your API credentials secure.
          </p>
        </CardContent>
      </Card>

      {/* Connection Status */}
      <Card className={`border-l-4 ${connectionStatus.connected ? 'border-l-green-500' : 'border-l-red-500'}`}>
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <Server className="w-4 h-4" />
            Connection Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${connectionStatus.connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              <div>
                <p className="text-white font-medium">
                  {connectionStatus.connected ? "Connected" : "Disconnected"}
                </p>
                <p className="text-slate-400 text-sm">{connectionStatus.message}</p>
              </div>
            </div>
            {connectionStatus.lastTested && (
              <p className="text-slate-500 text-xs">
                Last tested: {connectionStatus.lastTested.toLocaleString()}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* API Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Link className="w-4 h-4" />
              API Endpoint
            </CardTitle>
            <CardDescription className="text-slate-400">
              Your WHMCS API URL
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">API URL</Label>
              <Input
                value={config.apiUrl}
                onChange={(e) => setConfig({ ...config, apiUrl: e.target.value })}
                className="bg-slate-700/50 border-slate-600 text-white font-mono text-sm"
                placeholder="https://your-whmcs.com/includes/api.php"
              />
              <p className="text-slate-500 text-xs">
                Typically: https://your-domain.com/includes/api.php
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Key className="w-4 h-4" />
              API Credentials
            </CardTitle>
            <CardDescription className="text-slate-400">
              Your WHMCS API authentication
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">API Identifier</Label>
              <Input
                value={config.identifier}
                onChange={(e) => setConfig({ ...config, identifier: e.target.value })}
                className="bg-slate-700/50 border-slate-600 text-white font-mono text-sm"
                placeholder="Enter API identifier"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">API Secret</Label>
              <Input
                type="password"
                value={config.secret}
                onChange={(e) => setConfig({ ...config, secret: e.target.value })}
                className="bg-slate-700/50 border-slate-600 text-white font-mono text-sm"
                placeholder="Enter API secret"
              />
              <p className="text-slate-500 text-xs">
                Keep your API secret secure. Never share it publicly.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card className="bg-slate-800/30 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white text-base">How to Get WHMCS API Credentials</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm text-slate-300">
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">1</span>
              <p>Log into your WHMCS admin panel at <code className="bg-slate-700 px-1 rounded">https://client.infinitivecloud.com/admin</code></p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">2</span>
              <p>Go to <strong>Setup → Staff Management → API Credentials</strong></p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">3</span>
              <p>Click <strong>Add API Credential</strong> and choose <strong>API Credentials</strong> (not Deprecated API)</p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">4</span>
              <p>Enter an identifier (e.g., "infinitive-admin-panel") and grant necessary permissions</p>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">5</span>
              <p>Copy the identifier and secret key (shown only once!) and paste them above</p>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminWHMCSSettings;