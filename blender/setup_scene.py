"""Australian Legends Blender scene setup and GLB collection export helper.

Run this script from Blender's Scripting workspace. Safe to re-run: it reuses
named collections and only replaces the setup objects it owns.
"""
import bpy
from mathutils import Vector
from pathlib import Path


def get_collection(name):
    collection = bpy.data.collections.get(name)
    if collection is None:
        collection = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(collection)
    return collection


def move_to_collection(obj, collection):
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    collection.objects.link(obj)


def remove_setup_object(name):
    obj = bpy.data.objects.get(name)
    if obj is not None:
        bpy.data.objects.remove(obj, do_unlink=True)


def make_area_light(name, location, power, colour, size, target, collection):
    remove_setup_object(name)
    data = bpy.data.lights.new(name=name, type='AREA')
    data.energy = power
    data.color = colour
    data.shape = 'DISK'
    data.size = size
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


def setup_scene():
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    scene.render.resolution_percentage = 100

    # Filmic/AgX provides a stable, natural preview for game materials.
    scene.view_settings.view_transform = 'AgX'
    scene.world.color = (0.055, 0.07, 0.065)

    characters = get_collection('AL_Characters')
    creatures = get_collection('AL_Creatures')
    environment = get_collection('AL_Environment')
    lighting = get_collection('AL_Lighting')

    # A neutral floor for modelling, previews and turntable renders.
    remove_setup_object('AL_Studio_Floor')
    floor_mesh = bpy.data.meshes.new('AL_Studio_Floor_Mesh')
    floor_mesh.from_pydata(
        [(-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0)],
        [], [(0, 1, 2, 3)]
    )
    floor_mesh.update()
    floor = bpy.data.objects.new('AL_Studio_Floor', floor_mesh)
    environment.objects.link(floor)
    floor.location.z = -0.03
    material = bpy.data.materials.get('AL_Studio_Ground') or bpy.data.materials.new('AL_Studio_Ground')
    material.diffuse_color = (0.12, 0.16, 0.13, 1)
    floor.data.materials.clear()
    floor.data.materials.append(material)

    target = (0, 0, 1)
    make_area_light('AL_Key_Light', (4, -5, 7), 1100, (1.0, 0.82, 0.64), 5, target, lighting)
    make_area_light('AL_Fill_Light', (-5, -2, 4), 700, (0.62, 0.78, 1.0), 4, target, lighting)
    make_area_light('AL_Rim_Light', (1, 5, 5), 1300, (1.0, 0.72, 0.43), 3, target, lighting)

    remove_setup_object('AL_Studio_Camera')
    camera_data = bpy.data.cameras.new('AL_Studio_Camera')
    camera = bpy.data.objects.new('AL_Studio_Camera', camera_data)
    lighting.objects.link(camera)
    camera.location = (5.5, -8.5, 4.2)
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens = 50
    scene.camera = camera

    # Make the asset collections visible and easy to find in the Outliner.
    for collection in (characters, creatures, environment, lighting):
        collection.hide_viewport = False
        collection.hide_render = False

    # Select the character collection as the natural starting workspace.
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_distance = 8
            area.spaces.active.region_3d.view_location = (0, 0, 1)
            area.spaces.active.region_3d.view_perspective = 'PERSP'
    print('Australian Legends asset studio is ready.')


def export_collection_glb(collection_name, filepath):
    """Export every object in a named collection to a single GLB file."""
    collection = bpy.data.collections.get(collection_name)
    if collection is None:
        raise ValueError(f'Collection not found: {collection_name}')
    objects = list(collection.all_objects)
    if not objects:
        raise ValueError(f'Collection is empty: {collection_name}')

    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]

    output_path = bpy.path.abspath(filepath)
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_animations=True,
        export_skins=True,
        export_morph=True,
    )
    print(f'Exported {collection_name} -> {output_path}')


setup_scene()
