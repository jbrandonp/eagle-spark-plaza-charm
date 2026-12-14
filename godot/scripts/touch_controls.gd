extends Node2D
## Multitouch controls use Godot's own input actions; no simulated combat path.
const Host=preload("res://scripts/web_host.gd")
const W:float=116
const H:float=84
var buttons:Dictionary={}
var labels:Dictionary={}
var actions:Dictionary={"up":"move_forward","down":"move_back","left":"move_left","right":"move_right","attack":"touch_basic","primary":"touch_primary","secondary":"touch_secondary","dodge":"dodge","interact":"interact","hp":"potion_1","mana":"potion_2"}
var captions:Dictionary={"up":"N","down":"S","left":"O","right":"E","attack":"Frappe","primary":"Sort","secondary":"Geste","dodge":"Esquive","interact":"Main","hp":"Vie","mana":"Mana"}
func _ready()->void:
	var normal:=Image.create(int(W),int(H),false,Image.FORMAT_RGBA8)
	normal.fill(Color("#30251ddd"))
	var pressed:=Image.create(int(W),int(H),false,Image.FORMAT_RGBA8)
	pressed.fill(Color("#8f2d2dee"))
	var tex:=ImageTexture.create_from_image(normal)
	var active:=ImageTexture.create_from_image(pressed)
	for key in actions:
		var b:=TouchScreenButton.new()
		b.texture_normal=tex;b.texture_pressed=active;b.action=actions[key]
		var shape:=RectangleShape2D.new();shape.size=Vector2(W,H);b.shape=shape;b.shape_centered=true
		b.passby_press=false
		add_child(b);buttons[key]=b
		var label:=Label.new();label.text=captions[key];label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;label.vertical_alignment=VERTICAL_ALIGNMENT_CENTER;label.size=Vector2(W,H)
		label.add_theme_font_size_override("font_size",24);label.mouse_filter=Control.MOUSE_FILTER_IGNORE
		b.add_child(label);labels[key]=label
		if key in ["up","down","left","right"]:
			var points:Dictionary={"up":"58,15 32,47 47,47 47,69 69,69 69,47 84,47","down":"58,69 32,37 47,37 47,15 69,15 69,37 84,37","left":"23,42 55,16 55,31 93,31 93,53 55,53 55,68","right":"93,42 61,16 61,31 23,31 23,53 61,53 61,68"}
			var image:=Image.new()
			if image.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="116" height="84"><polygon fill="#ead9bc" points="%s"/></svg>'%points[key])==OK:
				var icon:=Sprite2D.new();icon.texture=ImageTexture.create_from_image(image);icon.centered=false;b.add_child(icon);label.hide()
	get_viewport().size_changed.connect(layout_buttons)
	layout_buttons()
func layout_buttons()->void:
	var size:Vector2=get_viewport().get_visible_rect().size
	var y:float=size.y-H*2-18
	var x:float=16
	var positions:Dictionary={"up":Vector2(x+W,y-H-6),"down":Vector2(x+W,y+H+6),"left":Vector2(x,y),"right":Vector2(x+W*2,y)}
	for i in range(7):
		var key:String=["attack","primary","secondary","dodge","interact","hp","mana"][i]
		positions[key]=Vector2(size.x-16-W*(3-i%3)-6*(2-i%3),size.y-16-H*(3-floori(float(i)/3))-6*(2-floori(float(i)/3)))
	for key in positions:buttons[key].position=positions[key]
func set_active(on:bool)->void:
	if visible==on:return
	if not on:
		for key in actions:
			if buttons[key].is_pressed():Input.action_release(actions[key])
	visible=on
func qa_positions()->Dictionary:
	var out:Dictionary={}
	var size:Vector2=get_viewport().get_visible_rect().size
	for key in buttons:
		var p:Vector2=buttons[key].position+Vector2(W,H)*0.5
		out[key]=[p.x/maxf(1,size.x),p.y/maxf(1,size.y)]
	return out
