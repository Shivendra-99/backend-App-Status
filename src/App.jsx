import { useState, useEffect, useRef } from 'react'
import SockJS from 'sockjs-client'
import { Client } from '@stomp/stompjs'
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Card,
  CardContent,
  Grid,
  AppBar,
  Toolbar,
  IconButton,
  Alert,
  CircularProgress,
  Chip,
  Divider
} from '@mui/material'
import {
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Refresh as RefreshIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Schedule as ScheduleIcon,
  HourglassEmpty as HourglassIcon
} from '@mui/icons-material'

// Create a Material-UI theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
})

function App() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState('disconnected')
  const [serviceStatuses, setServiceStatuses] = useState({})
  const [isOrchestrating, setIsOrchestrating] = useState(false)
  const stompClientRef = useRef(null)

  // WebSocket connection management
  const connectWebSocket = () => {
    if (stompClientRef.current?.connected) {
      stompClientRef.current.deactivate()
    }

    try {
      setConnectionStatus('connecting')
      
      const client = new Client({
        webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
        debug: function (str) {
          console.log(str)
        },
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000
      })

      client.onConnect = (frame) => {
        setIsConnected(true)
        setConnectionStatus('connected')
        console.log('Connected: ' + frame)
        
        // Subscribe to service status updates
        client.subscribe('/topic/service-status', (message) => {
          try {
            const status = JSON.parse(message.body)
            setServiceStatuses(prev => ({
              ...prev,
              [status.serviceName]: status
            }))
          } catch (error) {
            console.error('Error parsing message:', error)
          }
        })
      }

      client.onStompError = (frame) => {
        setIsConnected(false)
        setConnectionStatus('error')
        console.error('Broker reported error: ' + frame.headers['message'])
        console.error('Additional details: ' + frame.body)
      }

      client.onDisconnect = () => {
        setIsConnected(false)
        setConnectionStatus('disconnected')
        console.log('Disconnected')
      }

      client.activate()
      stompClientRef.current = client
    } catch (error) {
      console.error('Failed to connect:', error)
      setConnectionStatus('error')
    }
  }

  const disconnectWebSocket = () => {
    if (stompClientRef.current) {
      stompClientRef.current.deactivate()
    }
  }

  const startOrchestration = async () => {
    try {
      setIsOrchestrating(true)
      setServiceStatuses({})
      
      const response = await fetch('http://localhost:8080/api/orchestrate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          services: ['Service2', 'Service3', 'Service4', 'Service5', 'Service6'],
          message: 'Start orchestration'
        })
      })

      if (response.ok) {
        const result = await response.text()
        console.log('Orchestration started:', result)
      } else {
        console.error('Failed to start orchestration')
      }
    } catch (error) {
      console.error('Error starting orchestration:', error)
    }
  }

  const clearStatuses = async () => {
    try {
      await fetch('http://localhost:8080/api/clear', {
        method: 'POST'
      })
      setServiceStatuses({})
    } catch (error) {
      console.error('Error clearing statuses:', error)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'SUCCESS': return <CheckCircleIcon color="success" />
      case 'FAILED': return <ErrorIcon color="error" />
      case 'IN_PROGRESS': return <HourglassIcon color="warning" />
      case 'PENDING': return <ScheduleIcon color="disabled" />
      default: return <ScheduleIcon color="disabled" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'SUCCESS': return 'success'
      case 'FAILED': return 'error'
      case 'IN_PROGRESS': return 'warning'
      case 'PENDING': return 'default'
      default: return 'default'
    }
  }

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate()
      }
    }
  }, [])

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'success'
      case 'connecting': return 'warning'
      case 'error': return 'error'
      default: return 'default'
    }
  }

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected': return <WifiIcon />
      case 'connecting': return <CircularProgress size={20} />
      case 'error': return <WifiOffIcon />
      default: return <WifiOffIcon />
    }
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ flexGrow: 1 }}>
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Service Orchestration Dashboard
            </Typography>
            <Chip
              icon={getConnectionStatusIcon()}
              label={connectionStatus}
              color={getConnectionStatusColor()}
              size="small"
              sx={{ mr: 2 }}
            />
            <IconButton
              color="inherit"
              onClick={isConnected ? disconnectWebSocket : connectWebSocket}
            >
              <RefreshIcon />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4 }}>
          <Paper elevation={3} sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Service Orchestration Controls
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Button
                variant="contained"
                onClick={connectWebSocket}
                disabled={isConnected}
                startIcon={<WifiIcon />}
              >
                Connect to Service1
              </Button>
              <Button
                variant="outlined"
                onClick={disconnectWebSocket}
                disabled={!isConnected}
                startIcon={<WifiOffIcon />}
              >
                Disconnect
              </Button>
              <Divider orientation="vertical" flexItem />
              <Button
                variant="contained"
                color="primary"
                onClick={startOrchestration}
                disabled={!isConnected || isOrchestrating}
                startIcon={<PlayIcon />}
              >
                Start Orchestration
              </Button>
              <Button
                variant="outlined"
                onClick={clearStatuses}
                startIcon={<StopIcon />}
              >
                Clear Statuses
              </Button>
            </Box>
          </Paper>

          {connectionStatus === 'error' && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Failed to connect to Service1 WebSocket. Please make sure Service1 is running on port 8080.
            </Alert>
          )}

          <Grid container spacing={2}>
            {['Service2', 'Service3', 'Service4', 'Service5', 'Service6'].map((serviceName) => {
              const status = serviceStatuses[serviceName] || { status: 'PENDING', serviceName }
              return (
                <Grid item xs={12} sm={6} md={4} key={serviceName}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        {getStatusIcon(status.status)}
                        <Typography variant="h6" sx={{ ml: 1 }}>
                          {serviceName}
                        </Typography>
                      </Box>
                      <Chip
                        label={status.status}
                        color={getStatusColor(status.status)}
                        size="small"
                        sx={{ mb: 1 }}
                      />
                      {status.responseTime && (
                        <Typography variant="body2" color="text.secondary">
                          Response Time: {status.responseTime}ms
                        </Typography>
                      )}
                      {status.errorMessage && (
                        <Typography variant="body2" color="error">
                          Error: {status.errorMessage}
                        </Typography>
                      )}
                      {status.response && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Response: {JSON.stringify(status.response)}
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>

          <Box sx={{ mt: 3 }}>
            <Typography variant="body2" color="text.secondary">
              <strong>Instructions:</strong> 
              <br />1. Click "Connect to Service1" to establish WebSocket connection
              <br />2. Click "Start Orchestration" to begin calling all services sequentially
              <br />3. Watch real-time updates as each service responds
              <br />4. Each service call includes response time and status tracking
            </Typography>
          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  )
}

export default App
