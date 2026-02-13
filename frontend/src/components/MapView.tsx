import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Icon } from 'leaflet';

// Fix for Leaflet default icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = new Icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

// Custom Icons for Status
const RedIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/red-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const GreenIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/green-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const VioletIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/violet-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});


interface MapProps {
    nodes: any[];
}

export default function MapView({ nodes }: MapProps) {
    const center = [13.0300, 80.2250]; // Centered on T-Nagar
    const polylinePositions = nodes.map(n => [n.lat, n.lon]);

    return (
        <MapContainer center={center as any} zoom={13} style={{ height: '100%', width: '100%', borderRadius: '1rem' }}>
            {/* Dark Matter Tiles for Sci-Fi Look */}
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />

            <Polyline positions={polylinePositions} color="cyan" weight={3} opacity={0.7} dashArray="5, 10" />

            {nodes.map(node => (
                <Marker
                    key={node.id}
                    position={[node.lat, node.lon]}
                    icon={node.status === 'CRITICAL' ? RedIcon : node.status === 'WARNING' ? VioletIcon : GreenIcon}
                >
                    <Popup className="custom-popup">
                        <div className="p-2 text-gray-900">
                            <h3 className="font-bold">{node.name}</h3>
                            <p>Flow: {node.flow_rate} L/min</p>
                            <p>Pressure: {node.pressure} bar</p>
                            <p>WSI: {node.wsi}</p>
                            <p className="font-bold">Status: {node.status}</p>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
}
