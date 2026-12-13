import { useQuery } from '@tanstack/react-query'
import { Button, Card, Table, Tag, type TableProps } from 'antd'
import DevicePicker, { DeviceOffline, PickFirst } from '../../components/DevicePicker'
import { Icon, Th } from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import { useDeviceParam } from '../../hooks/useDeviceParam'
import { useNotSupported } from '../../hooks/useNotSupported'
import { t } from '../../i18n'
import { userMessage } from '../../services/http'
import { containersQuery } from '../../services/queries'
import type { DockerContainer } from '../../types/remote'

// A word beside each tag, so the state never rests on colour alone.
const STATE = () => ({
  running: <Tag color="success">{t('running')}</Tag>,
  paused: <Tag color="warning">{t('paused')}</Tag>,
  exited: <Tag color="default">{t('stopped')}</Tag>,
})

export default function DockerPage() {
  const { devices, deviceId, device, setDeviceId } = useDeviceParam()
  const notSupported = useNotSupported()
  const containers = useQuery({ ...containersQuery(deviceId), enabled: Boolean(device?.online) })

  const columns: TableProps<DockerContainer>['columns'] = [
    {
      title: <Th icon="box" label={t('Container')} />,
      key: 'name',
      render: (_, c) => <span className="strong">{c.name}</span>,
    },
    { title: <Th icon="files" label={t('Image')} />, key: 'image', render: (_, c) => <code>{c.image}</code> },
    {
      title: <Th icon="pulse" label={t('Status')} />,
      key: 'state',
      render: (_, c) => STATE()[c.state],
    },
    { title: <Th icon="clock" label={t('Details')} />, key: 'details', render: (_, c) => c.status },
    {
      title: <Th icon="chip" label={t('Ports')} />,
      key: 'ports',
      render: (_, c) => (c.ports.length ? c.ports.map((p) => <div key={p}><code>{p}</code></div>) : <span className="muted">—</span>),
    },
    {
      title: <Th icon="more" label={t('Actions')} />,
      key: 'actions',
      render: (_, c) => (
        <div className="row-actions">
          <Button size="small" onClick={() => notSupported(t('Restarting a container'))}>
            {t('Restart')}
          </Button>
          <Button size="small" onClick={() => notSupported(c.state === 'exited' ? t('Starting a container') : t('Stopping a container'))}>
            {c.state === 'exited' ? t('Start') : t('Stop')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack">
      <PageHeader
        title={t('Docker')}
        subtitle={t('See the containers on a device and start, stop or restart them.')}
        actions={<DevicePicker devices={devices} deviceId={deviceId} onChange={setDeviceId} />}
      />

      {!device ? (
        <Card>
          <PickFirst icon="box" what={t('list the containers on')} />
        </Card>
      ) : !device.online ? (
        <Card>
          <DeviceOffline device={device} />
        </Card>
      ) : (
        <Card className="table-card" title={t('Containers on {host}', { host: device.host })} styles={{ body: { padding: 0 } }}>
          <Table<DockerContainer>
            columns={columns}
            dataSource={containers.data}
            loading={containers.isPending}
            rowKey="id"
            pagination={false}
            scroll={{ x: 'max-content' }}
            locale={{
              emptyText: (
                <div className="empty">
                  <Icon name="box" size={28} />
                  <span>
                    {containers.error
                      ? t("The container list didn't load. {reason}", { reason: userMessage(containers.error) })
                      : t('No containers on {host}.', { host: device.host })}
                  </span>
                </div>
              ),
            }}
          />
        </Card>
      )}
    </div>
  )
}
