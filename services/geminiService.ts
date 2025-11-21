
import { GoogleGenAI, Type } from "@google/genai";
import { VRPNode, FleetConfig, VRPSolution, Vehicle, LocationType } from '../types';

export const solveVRP = async (
  nodes: VRPNode[], 
  vehicles: Vehicle[], 
  fleetConfig: FleetConfig, 
  realDistanceMatrixText?: string
): Promise<VRPSolution> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key no encontrada. Por favor configura process.env.API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey });

  const depots = nodes.filter(n => n.type === LocationType.DEPOT);
  const customers = nodes.filter(n => n.type === LocationType.CUSTOMER);

  if (depots.length === 0) throw new Error("Se requiere al menos un depósito.");
  if (vehicles.length === 0) throw new Error("No hay vehículos configurados en la flota.");

  const prompt = `
    Act as a generic Vehicle Routing Problem (VRP) solver engine.
    Specifically: Multi-Depot VRP (MDVRP) with Heterogeneous Fleet.
    
    DATA:
    
    DEPOTS (Start/End Locations):
    ${depots.map(d => `- ID: ${d.id} (${d.name || 'Depot'}), Lat: ${d.position.lat}, Lng: ${d.position.lng}, Window: ${d.timeWindow.start}-${d.timeWindow.end}`).join('\n')}
    
    VEHICLES (Heterogeneous Fleet):
    ${vehicles.map(v => `- ID: ${v.id} (${v.name})
       Home Depot: ${v.startDepotId} (Must start/end here)
       Max Weight: ${v.capacityWeight}
       Max Volume: ${v.capacityVolume}
       Skills: [${v.skills.join(', ')}]
       Costs: $${v.fixedCost} fixed + $${v.costPerKm}/km
    `).join('\n')}
    
    CUSTOMERS (Orders):
    ${customers.map(c => `- ID: ${c.id}, Lat: ${c.position.lat}, Lng: ${c.position.lng}
       Weight: ${c.demandWeight}
       Volume: ${c.demandVolume}
       Required Skills: [${(c.requiredSkills || []).join(', ')}]
       Window: ${c.timeWindow.start}-${c.timeWindow.end}
       Service Duration: ${c.serviceDuration || 0} minutes
       Priority: ${c.priority || 'medium'}
    `).join('\n')}

    ${realDistanceMatrixText ? `
    REAL DISTANCE MATRIX (Use for strict cost calculation):
    ${realDistanceMatrixText}
    ` : 'Use Haversine distance for calculations.'}

    OBJECTIVE:
    Minimize Total Cost while maximizing service level for High Priority customers.
    
    HARD CONSTRAINTS:
    1. Multi-Depot: Every vehicle route MUST start and end at its specific "Home Depot" ID defined in the vehicle list.
    2. Skills: A vehicle cannot serve a customer if it misses any of the customer's Required Skills.
    3. Capacities: Sum of Weight <= Max Weight AND Sum of Volume <= Max Volume.
    4. Time Windows & Service Times: 
       - A vehicle arrives at a node.
       - It MUST wait for the duration of 'Service Duration' (in minutes) before leaving for the next node.
       - Departure Time = Arrival Time + Service Duration (converted to hours).
       - Next Node Arrival = Current Departure + Travel Time.
       - Service must happen within windows.
    5. Priorities: If fleet capacity is exceeded, you MUST drop 'low' priority customers before 'high' or 'critical' ones. Critical customers must be served if physically possible.
    
    OUTPUT JSON:
    {
      "routes": [
        {
          "vehicleId": "id_of_vehicle",
          "steps": [
             { "nodeId": "customer_id", "arrivalTime": 9.5, "loadWeightOnArrival": 50, "loadVolumeOnArrival": 5 }
          ],
          "totalDistance": 120.5,
          "totalLoad": 500,
          "cost": 150
        }
      ],
      "totalDistance": 120.5,
      "totalCost": 150,
      "totalUnassigned": 0,
      "status": "OPTIMAL"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            routes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  vehicleId: { type: Type.STRING },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        nodeId: { type: Type.STRING },
                        arrivalTime: { type: Type.NUMBER },
                        loadWeightOnArrival: { type: Type.NUMBER },
                        loadVolumeOnArrival: { type: Type.NUMBER }
                      }
                    }
                  },
                  totalDistance: { type: Type.NUMBER },
                  totalLoad: { type: Type.NUMBER },
                  cost: { type: Type.NUMBER },
                  color: { type: Type.STRING }
                }
              }
            },
            totalDistance: { type: Type.NUMBER },
            totalCost: { type: Type.NUMBER },
            totalUnassigned: { type: Type.INTEGER },
            status: { type: Type.STRING }
          }
        }
      }
    });

    const textResponse = response.text;
    if (!textResponse) throw new Error("No response from AI");

    const result = JSON.parse(textResponse) as VRPSolution;
    
    // Assign colors for visualization
    const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#ec4899', '#f97316', '#06b6d4'];
    result.routes.forEach((route, index) => {
        route.color = colors[index % colors.length];
    });

    return result;
  } catch (error) {
    console.error("Error solving VRP:", error);
    throw error;
  }
};
