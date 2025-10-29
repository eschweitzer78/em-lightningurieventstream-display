import {
  LightningElement,
  track
} from 'lwc';
import {
  subscribe,
  unsubscribe,
  onError,
  setDebugFlag
} from 'lightning/empApi';

const CHANNEL = '/event/LightningURIEventStream';

export default class EmClient extends LightningElement {
  isConnected = false;
  isSubscribing = false;
  subscription = null;
  @track events = [];
  status = 'Disconnected';
  errorMsg = '';
  replayId = -1; // -1 = only new events
  eventIndex = 1;

  connectedCallback() {
    // Prefer Pub/Sub API client when available
    try {
      setDebugFlag(false);
      onError((error) => {
        this.errorMsg = JSON.stringify(error, null, 2);
      });
    } catch (e) {
      // ignore if not available
    }
  }

  get hasEvents() {
    return this.events?.length > 0;
  }

  get notHasEvents() {
    return !this.hasEvents;
  }

  handleConnect = async () => {
    if (this.isConnected || this.isSubscribing) return;
    this.errorMsg = '';
    this.isSubscribing = true;
    this.status = 'Connecting...';

    try {
      const messageCallback = (message) => {
        // LightningURIEventStream payload is under message.data.payload
        const payload = message?.data?.payload || {};
        console.log('message callback z', payload);

        try {
          const eventRow = {
            eventUuid: payload.EventIdentifier || this.eventIndex++,
            time: new Date().toLocaleTimeString(),
            operation: payload.Operation || '',
            pageUrl: payload.PageUrl || '',
            recordId: payload.RecordId || '',
            userId: payload.UserId || ''
          };

          console.log('eventRow', eventRow);

          // Prepend newest
          this.events = [eventRow, ...(this.events || [])].slice(0, 200);
        } catch(e) {
          console.debug('error', e && e.message ? e.message : JSON.stringify(e));
        }

        console.log('events', JSON.stringify(this.events));
      };

      subscribe(CHANNEL, this.replayId, messageCallback).then((response) => {
        // Response contains the subscription information on subscribe call
        console.log(
          'Subscription request sent to: ',
          JSON.stringify(response.channel)
        );
        this.subscription = response;
        this.isConnected = true;
        this.status = 'Connected';
      });

    } catch (e) {
      this.errorMsg = e && e.message ? e.message : JSON.stringify(e);
      this.status = 'Error';
    } finally {
      this.isSubscribing = false;
    }
  };

  handleDisconnect = async () => {
    if (!this.isConnected || !this.subscription) return;
    this.status = 'Disconnecting...';
    this.errorMsg = '';

    try {
      unsubscribe(this.subscription, (response) => {
            console.log('unsubscribe() response: ', JSON.stringify(response));
            // Response is true for successful unsubscribe
        });
    } catch (e) {
      // log and continue cleanup
      this.errorMsg = e && e.message ? e.message : JSON.stringify(e);
    } finally {
      this.subscription = null;
      this.isConnected = false;
      this.status = 'Disconnected';
    }
  };

  // UI handlers
  handleToggle() {
    if (this.isConnected) {
      this.handleDisconnect();
    } else {
      this.handleConnect();
    }
  }

  handleClear() {
    this.events = [];
  }

  get connectButtonVariant() {
    return this.isConnected ? 'destructive' : 'brand';
  }

  get connectButtonLabel() {
    return this.isConnected ? 'Disconnect' : 'Connect';
  }

  get statusClassName() {
    return this.isConnected ? 'slds-text-color_success' : 'slds-text-color_error';
  }
}